module "vpc" {
  source   = "./modules/vpc"
  name     = "gisfy-demo"
  vpc_cidr = "10.20.0.0/16"
}

module "ec2" {
  source           = "./modules/ec2"
  name             = "gisfy-demo"
  vpc_id           = module.vpc.vpc_id
  subnet_id        = module.vpc.public_subnet_ids[0]
  ssh_allowed_cidr = var.ssh_allowed_cidr
  key_name         = var.ec2_key_name
}

module "rds" {
  source                = "./modules/rds"
  name                  = "gisfy-demo"
  subnet_ids            = module.vpc.public_subnet_ids
  vpc_id                = module.vpc.vpc_id
  allowed_db_cidr       = var.allowed_db_cidr
  app_security_group_id = module.ec2.security_group_id
  db_password           = var.db_password
}
