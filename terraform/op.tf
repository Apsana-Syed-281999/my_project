output "chargeway" {
  value = {
    cluster_name                  = aws_eks_cluster.chargeway.name
    vpc_id                        = var.vpc_id
    public_subnet_ids             = var.public_subnet_ids
    eks_cluster_security_group_id = aws_eks_cluster.chargeway.vpc_config[0].cluster_security_group_id
    managed_node_group_asg_names = flatten([
      for group in aws_eks_node_group.private.resources : [
        for asg in group.autoscaling_groups : asg.name
      ]
    ])
    alb_dns_name = aws_lb.chargeway.dns_name
	app_security_group_id = aws_security_group.chargeway.id
  }
}

