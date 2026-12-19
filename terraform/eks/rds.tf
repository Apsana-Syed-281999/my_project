resource "aws_db_subnet_group" "chargeway" {
  name       = "chargeway-rds"
  subnet_ids = var.private_subnet_ids
}

resource "aws_security_group" "rds" {
  name        = "chargeway-rds"
  description = "Private MySQL access for ChargeWay"
  vpc_id      = var.vpc_id
}

resource "aws_vpc_security_group_ingress_rule" "mysql_from_eks" {
  security_group_id            = aws_security_group.rds.id
  referenced_security_group_id = aws_eks_cluster.chargeway.vpc_config[0].cluster_security_group_id
  ip_protocol                  = "tcp"
  from_port                    = 3306
  to_port                      = 3306
}

resource "aws_db_instance" "chargeway" {
  identifier     = "chargeway-mysql"
  engine         = "mysql"
  engine_version = "8.4"
  instance_class = "db.t4g.micro"

  allocated_storage = 20
  storage_type      = "gp3"
  storage_encrypted = true

  db_subnet_group_name   = aws_db_subnet_group.chargeway.name
  vpc_security_group_ids = [aws_security_group.rds.id]
  publicly_accessible    = false
  multi_az               = false

  username                    = "dbadmin"
  manage_master_user_password = true

  backup_retention_period   = 7
  deletion_protection       = true
  skip_final_snapshot       = false
  final_snapshot_identifier = "chargeway-mysql-final"
}

output "rds_mysql_host" {
  description = "Private MySQL hostname for the backend services"
  value       = aws_db_instance.chargeway.address
}
