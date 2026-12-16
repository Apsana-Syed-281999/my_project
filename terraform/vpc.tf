locals {
  subnets = {
    public-a  = { az = "us-east-1a", cidr = "10.0.1.0/24", public = true }
    public-b  = { az = "us-east-1b", cidr = "10.0.2.0/24", public = true }
    private-a = { az = "us-east-1a", cidr = "10.0.11.0/24", public = false }
    private-b = { az = "us-east-1b", cidr = "10.0.12.0/24", public = false }
  }
}

resource "aws_vpc" "chargeway" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = { Name = "chargeway-vpc" }
}

resource "aws_subnet" "chargeway" {
  for_each = local.subnets

  vpc_id            = aws_vpc.chargeway.id
  availability_zone = each.value.az
  cidr_block        = each.value.cidr

  tags = {
    Name = "chargeway-${each.key}"
    (each.value.public ? "kubernetes.io/role/elb" : "kubernetes.io/role/internal-elb") = "1"
  }
}

resource "aws_internet_gateway" "chargeway" {
  vpc_id = aws_vpc.chargeway.id

  tags = { Name = "chargeway-igw" }
}

resource "aws_nat_gateway" "chargeway" {
  vpc_id            = aws_vpc.chargeway.id
  availability_mode = "regional"
  connectivity_type = "public"

  depends_on = [aws_internet_gateway.chargeway]

  tags = { Name = "chargeway-regional-nat" }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.chargeway.id

  tags = { Name = "chargeway-public-rt" }
}

resource "aws_route" "public_default" {
  route_table_id         = aws_route_table.public.id
  destination_cidr_block = "0.0.0.0/0"
  gateway_id             = aws_internet_gateway.chargeway.id
}

resource "aws_route_table" "private" {
  vpc_id = aws_vpc.chargeway.id

  tags = { Name = "chargeway-private-rt" }
}

resource "aws_route" "private_default" {
  route_table_id         = aws_route_table.private.id
  destination_cidr_block = "0.0.0.0/0"
  nat_gateway_id         = aws_nat_gateway.chargeway.id
}

resource "aws_route_table_association" "chargeway" {
  for_each = local.subnets

  subnet_id      = aws_subnet.chargeway[each.key].id
  route_table_id = each.value.public ? aws_route_table.public.id : aws_route_table.private.id
}

