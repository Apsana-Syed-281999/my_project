# The public load balancer. EKS workers remain in private subnets.
resource "aws_security_group" "alb" {
  name        = "chargeway-alb"
  description = "Security group for the public ChargeWay ALB"
  vpc_id      = var.vpc_id

  dynamic "ingress" {
    for_each = [80]

    content {
      description = "Frontend HTTP from the trusted client network"
      protocol    = "tcp"
      from_port   = ingress.value
      to_port     = ingress.value
      cidr_blocks = [var.frontend_client_cidr]
    }
  }

  egress {
    description     = "Forward requests and health checks to the worker NodePort"
    protocol        = "tcp"
    from_port       = 30080
    to_port         = 30080
    security_groups = [aws_eks_cluster.chargeway.vpc_config[0].cluster_security_group_id]
  }
}

resource "aws_vpc_security_group_ingress_rule" "nodes_from_alb" {
  security_group_id            = aws_eks_cluster.chargeway.vpc_config[0].cluster_security_group_id
  referenced_security_group_id = aws_security_group.alb.id
  ip_protocol                  = "tcp"
  from_port                    = 30080
  to_port                      = 30080
}

resource "aws_lb" "chargeway" {
  name               = "chargeway-alb"
  internal           = false
  load_balancer_type = "application"
  subnets            = var.public_subnet_ids
  security_groups    = [aws_security_group.alb.id]
}

resource "aws_lb_target_group" "frontend" {
  name        = "chargeway-frontend"
  port        = 30080
  protocol    = "HTTP"
  target_type = "instance"
  vpc_id      = var.vpc_id

  health_check {
    path = "/"
  }
}

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.chargeway.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.frontend.arn
  }
}

# Register current and future worker instances via the managed node group's ASG.
resource "aws_autoscaling_attachment" "frontend" {
  autoscaling_group_name = one(flatten([
    for group in aws_eks_node_group.private.resources : [
      for asg in group.autoscaling_groups : asg.name
    ]
  ]))
  lb_target_group_arn = aws_lb_target_group.frontend.arn
}

