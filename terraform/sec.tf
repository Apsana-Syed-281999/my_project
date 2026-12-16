resource "aws_security_group" "chargeway" {
  name        = "chargeway-app"
  description = "ChargeWay application traffic"
  vpc_id      = aws_vpc.chargeway.id

  ingress {
    description = "Frontend HTTP from the trusted/all client network"
    protocol    = "tcp"
    from_port   = 80
    to_port     = 80
    cidr_blocks = ["0.0.0.0/0"]
  }

  dynamic "ingress" {
  for_each = [8081, 8082, 8083, 8084, 3306]

	content {
		protocol  = "tcp"
		from_port = ingress.value
		to_port   = ingress.value
		self      = true
	}
  }

  egress {
    description = "Allow outbound IPv4 traffic"
    protocol    = "-1"
    from_port   = 0
    to_port     = 0
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = { Name = "chargeway-app-sg" }
}
