variable "name" { type = string }
variable "subnet_ids" { type = list(string) }
variable "vpc_id" { type = string }
variable "allowed_db_cidr" { type = string }
variable "db_password" {
  type      = string
  sensitive = true
}
