# Enable NetworkPolicy enforcement on the EKS-managed VPC CNI.
resource "aws_eks_addon" "cni" {
  cluster_name                = aws_eks_cluster.chargeway.name
  addon_name                  = "vpc-cni"
  resolve_conflicts_on_create = "OVERWRITE"
  resolve_conflicts_on_update = "OVERWRITE"
  configuration_values       = jsonencode({ enableNetworkPolicy = "true" })

  depends_on = [aws_eks_node_group.private]
}

resource "aws_eks_addon" "pod_identity" {
  cluster_name = aws_eks_cluster.chargeway.name
  addon_name   = "eks-pod-identity-agent"

  depends_on = [aws_eks_node_group.private]
}

resource "aws_eks_addon" "ebs" {
  cluster_name = aws_eks_cluster.chargeway.name
  addon_name   = "aws-ebs-csi-driver"

  pod_identity_association {
    role_arn        = aws_iam_role.ebs.arn
    service_account = "ebs-csi-controller-sa"
  }

  depends_on = [aws_eks_addon.pod_identity, aws_iam_role_policy_attachment.ebs]
}

# Provides CPU and memory metrics for the application HPAs.
resource "aws_eks_addon" "metrics_server" {
  cluster_name = aws_eks_cluster.chargeway.name
  addon_name   = "metrics-server"

  depends_on = [aws_eks_node_group.private]
}

