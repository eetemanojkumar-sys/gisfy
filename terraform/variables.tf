variable "aws_region" {
  description = "AWS region for the demo"
  type        = string
  default     = "ap-south-1"
}

variable "db_password" {
  description = "Password for the demo RDS database"
  type        = string
  sensitive   = true
}

variable "allowed_db_cidr" {
  description = "Your public IP with /32, allowed to connect to RDS"
  type        = string
}
