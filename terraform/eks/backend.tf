terraform {
  required_version = ">= 1.10.0"

  backend "s3" {
    bucket         = "apsana.2026"
    key            = "chargeway/eks/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    use_lockfile   = true
    use_path_style = true
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.30"
    }
  }
}
