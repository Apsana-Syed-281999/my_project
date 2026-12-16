variable "vpc_id" { type = string }

variable "public_subnet_ids" { type = list(string) }

variable "private_subnet_ids" { type = list(string) }

variable "admin_principal_arn" {
  description = "IAM user or role ARN for kubectl and Helm. For SSO use the IAM role ARN, not an STS assumed-role ARN."
  type        = string
}

variable "admin_cidr" {
  description = "Trusted public IPv4 CIDR for the EKS API, e.g. your administrator workstation IP with /32."
  type        = string
}

variable "kubernetes_version" {
  description = "Optionally pin a supported Kubernetes minor version; null lets EKS choose its default."
  type        = string
  default     = null
}

variable "frontend_client_cidr" {
  description = "Trusted public IPv4 CIDR that may access the lab ALB (use your browser's public IPv4 plus /32)."
  type        = string
}

