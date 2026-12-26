import base64
import os
import sys
import time
import oci

INSTANCE_NAME = "college-info-server"
POLL_INTERVAL_SECONDS = 65
MAX_POLL_CYCLES = 4  # ~4.5 minutes per run, 1 launch call per 65s to avoid 429 TooManyRequests

CLOUD_INIT_SCRIPT = """#!/bin/bash
set -e
# 2GB swap for safety
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# Open ports 80 and 443 in OS firewall (OCI Ubuntu images block them in iptables by default)
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT || true
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT || true
netfilter-persistent save || true

# Install Docker & Docker Compose
apt-get update -y
apt-get install -y ca-certificates curl git iptables-persistent
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" > /etc/apt/sources.list.d/docker.list
apt-get update -y
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker
usermod -aG docker ubuntu || true

# Clone College Info repository
if [ ! -d /opt/college-info ]; then
  git clone https://github.com/Aditya7015/college-info.git /opt/college-info
fi
chown -R ubuntu:ubuntu /opt/college-info
"""


def get_env(name: str) -> str:
    val = os.environ.get(name, "").strip()
    if not val:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return val


def main() -> int:
    tenancy = get_env("OCI_TENANCY_OCID")
    user = get_env("OCI_USER_OCID")
    fingerprint = get_env("OCI_FINGERPRINT")
    region = os.environ.get("OCI_REGION", "ap-mumbai-1").strip() or "ap-mumbai-1"
    key_content = get_env("OCI_KEY_CONTENT")
    subnet_id = get_env("OCI_SUBNET_OCID")
    ssh_pub_key = get_env("OCI_SSH_PUBLIC_KEY")
    compartment_id = os.environ.get("OCI_COMPARTMENT_OCID", "").strip() or tenancy

    config = {
        "user": user,
        "key_content": key_content,
        "fingerprint": fingerprint,
        "tenancy": tenancy,
        "region": region,
    }
    oci.config.validate_config(config)

    identity = oci.identity.IdentityClient(config)
    compute = oci.core.ComputeClient(config)
    network = oci.core.VirtualNetworkClient(config)

    # Guard: never provision a second instance if college-info-server already exists
    existing = compute.list_instances(
        compartment_id=compartment_id,
        display_name=INSTANCE_NAME,
    ).data
    active = [
        inst
        for inst in existing
        if inst.lifecycle_state not in ("TERMINATED", "TERMINATING")
    ]
    if active:
        inst = active[0]
        print(
            f"Instance '{INSTANCE_NAME}' already exists (id={inst.id}, state={inst.lifecycle_state}, shape={inst.shape}). Skipping creation."
        )
        if inst.lifecycle_state == "RUNNING":
            vnics = compute.list_vnic_attachments(
                compartment_id=compartment_id, instance_id=inst.id
            ).data
            for va in vnics:
                if va.lifecycle_state == "ATTACHED":
                    vnic = network.get_vnic(va.vnic_id).data
                    print(f"PUBLIC_IP={vnic.public_ip}")
        return 0

    ads = identity.list_availability_domains(compartment_id).data
    if not ads:
        raise RuntimeError("No availability domains found in tenancy.")

    # Find latest Always Free compatible Canonical Ubuntu ARM image
    images = compute.list_images(
        compartment_id=compartment_id,
        operating_system="Canonical Ubuntu",
        shape="VM.Standard.A1.Flex",
        sort_by="TIMECREATED",
        sort_order="DESC",
    ).data
    if not images:
        raise RuntimeError("Could not locate an Ubuntu aarch64 image for VM.Standard.A1.Flex.")
    ubuntu_arm_image = next(
        (img for img in images if "Minimal" in img.display_name and "24.04" in img.display_name),
        images[0],
    )
    print(f"Selected image: {ubuntu_arm_image.display_name} ({ubuntu_arm_image.id})")

    user_data_b64 = base64.b64encode(CLOUD_INIT_SCRIPT.encode("utf-8")).decode("utf-8")

    # Alternate specs (1 launch attempt per cycle to stay strictly under OCI 429 rate limits)
    attempts = [
        {"ocpus": 1.0, "memory_in_gbs": 6.0},
        {"ocpus": 2.0, "memory_in_gbs": 12.0},
    ]

    for cycle in range(1, MAX_POLL_CYCLES + 1):
        spec = attempts[(cycle - 1) % len(attempts)]
        ad = ads[(cycle - 1) % len(ads)]
        print(
            f"--- Poll cycle {cycle}/{MAX_POLL_CYCLES}: AD={ad.name}, shape=VM.Standard.A1.Flex ({spec['ocpus']} OCPU, {spec['memory_in_gbs']} GB) ---"
        )
        details = oci.core.models.LaunchInstanceDetails(
            availability_domain=ad.name,
            compartment_id=compartment_id,
            display_name=INSTANCE_NAME,
            shape="VM.Standard.A1.Flex",
            shape_config=oci.core.models.LaunchInstanceShapeConfigDetails(
                ocpus=spec["ocpus"],
                memory_in_gbs=spec["memory_in_gbs"],
            ),
            source_details=oci.core.models.InstanceSourceViaImageDetails(
                source_type="image",
                image_id=ubuntu_arm_image.id,
                boot_volume_size_in_gbs=50,
            ),
            create_vnic_details=oci.core.models.CreateVnicDetails(
                subnet_id=subnet_id,
                assign_public_ip=True,
            ),
            metadata={
                "ssh_authorized_keys": ssh_pub_key,
                "user_data": user_data_b64,
            },
        )
        try:
            resp = compute.launch_instance(details)
            print(
                f"SUCCESS! Provisioned Always Free VM id={resp.data.id}, state={resp.data.lifecycle_state}"
            )
            return 0
        except oci.exceptions.ServiceError as exc:
            msg = (exc.message or "").lower()
            if exc.status == 429 or "toomanyrequests" in (exc.code or "").lower() or "too many requests" in msg:
                print(f"Rate limited by OCI ({exc.status}: {exc.message}). Backing off cleanly for 90s...")
                if cycle < MAX_POLL_CYCLES:
                    time.sleep(90)
                continue
            if exc.status == 500 or "out of" in msg or "capacity" in msg or "limit" in msg:
                print(f"Capacity unavailable right now ({exc.status}: {exc.message})")
            else:
                raise
        if cycle < MAX_POLL_CYCLES:
            print(f"Sleeping {POLL_INTERVAL_SECONDS}s before next capacity check...")
            time.sleep(POLL_INTERVAL_SECONDS)

    print("Still waiting on Oracle Mumbai AD-1 Always Free capacity; next cron run will retry.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
