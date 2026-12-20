module "vpc" {
  source     = "./modules/vpc"
  name       = "gisfy-demo"
  vpc_cidr   = "10.20.0.0/16"
}

module "rds" {
  source           = "./modules/rds"
  name             = "gisfy-demo"
  subnet_ids       = module.vpc.public_subnet_ids
  vpc_id           = module.vpc.vpc_id
  allowed_db_cidr  = var.allowed_db_cidr
  db_password      = var.db_password
}
