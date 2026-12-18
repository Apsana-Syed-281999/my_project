output "vpc_id" {
  description = "ID of the ChargeWay VPC."
  value       = aws_vpc.chargeway.id
}

output "public_subnet_ids" {
  description = "IDs of the public subnets used by the load balancer."
  value = [
    for key, subnet in local.subnets : aws_subnet.chargeway[key].id
    if subnet.public
  ]
}

output "private_subnet_ids" {
  description = "IDs of the private subnets used by the EKS cluster and node group."
  value = [
    for key, subnet in local.subnets : aws_subnet.chargeway[key].id
    if !subnet.public
  ]
}

