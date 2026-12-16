vpc_id = "REPLACE_WITH_ACTUAL_VPC_ID"

public_subnet_ids = [
  "REPLACE_WITH_ACTUAL_SN_PUBLIC_1A", # Existing public subnet ID in us-east-1a.
  "REPLACE_WITH_ACTUAL_SN_PUBLIC_1B", # Existing public subnet ID in us-east-1b.
]

private_subnet_ids = [
  "REPLACE_WITH_ACTUAL_SN_PRIVATE_1A", # Existing private subnet ID in us-east-1a.
  "REPLACE_WITH_ACTUAL_SN_PRIVATE_1B", # Existing private subnet ID in us-east-1b.
]

admin_principal_arn = "REPLACE_WITH_ACTUAL_ADMIN_IAM_ARN"
admin_cidr          = "REPLACE_WITH_ACTUAL_ADMIN_CIDR" # Public IPv4 plus /32 for kubectl/Helm.
# kubernetes_version = "1.xx" # Optional: choose a currently supported minor version.

frontend_client_cidr = "REPLACE_WITH_YOUR_PUBLIC_IPV4_CIDR" # Browser egress IP with /32.

