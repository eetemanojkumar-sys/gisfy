const express = require("express");
const { Pool } = require("pg");
const app = express();
app.use(express.json({ limit: "2mb" }));
const pool = new Pool({
  host: process.env.DB_HOST || "database", port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || "gisfy", user: process.env.DB_USER || "gisfyuser",
  password: process.env.DB_PASSWORD || "localpassword",
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
  max: 10, connectionTimeoutMillis: 5000
});
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function initializeDatabase() {
  await pool.query("CREATE TABLE IF NOT EXISTS assets (id BIGSERIAL PRIMARY KEY, asset_code VARCHAR(40) UNIQUE NOT NULL, name VARCHAR(160) NOT NULL, category VARCHAR(80) NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'Operational', location VARCHAR(180) NOT NULL, latitude DOUBLE PRECISION NOT NULL, longitude DOUBLE PRECISION NOT NULL, description TEXT DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  await pool.query("CREATE TABLE IF NOT EXISTS inspections (id BIGSERIAL PRIMARY KEY, asset_id BIGINT NOT NULL REFERENCES assets(id) ON DELETE CASCADE, inspector VARCHAR(120) NOT NULL, condition VARCHAR(30) NOT NULL, notes TEXT DEFAULT '', inspected_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  const count = await pool.query("SELECT COUNT(*)::int AS count FROM assets");
  if (!count.rows[0].count) await pool.query("INSERT INTO assets (asset_code,name,category,status,location,latitude,longitude,description) VALUES ('GIS-001','City Water Tank','Water','Operational','Hyderabad - Kukatpally',17.4933,78.3996,'Elevated storage reservoir'),('GIS-002','Street Light 042','Electrical','Maintenance','Hyderabad - Madhapur',17.4483,78.3915,'LED street lighting point'),('GIS-003','Public Park','Recreation','Operational','Hyderabad - Kondapur',17.4610,78.3560,'Community green space'),('GIS-004','Storm Water Drain','Drainage','Inspection Due','Hyderabad - Gachibowli',17.4401,78.3489,'Primary storm water channel')");
}
app.get("/health", (_req,res)=>res.json({status:"healthy"}));
app.get("/ready", asyncRoute(async (_req,res)=>{await pool.query("SELECT 1");res.json({status:"ready",database:"connected"});}));
app.get("/api", (_req,res)=>res.json({name:"GISFY Asset Operations API",version:"1.0.0"}));
app.get("/api/assets", asyncRoute(async (req,res)=>{
  const values=[]; let sql="SELECT * FROM assets WHERE 1=1";
  if(req.query.search){values.push("%"+req.query.search+"%");sql+=" AND (name ILIKE $1 OR asset_code ILIKE $1 OR location ILIKE $1 OR category ILIKE $1)";}
  if(req.query.status && req.query.status!=="All"){values.push(req.query.status);sql+=" AND status = $"+values.length;}
  const result=await pool.query(sql+" ORDER BY id DESC",values);res.json(result.rows);
}));
app.post("/api/assets", asyncRoute(async (req,res)=>{
  const b=req.body;
  if(![b.asset_code,b.name,b.category,b.location].every(v=>typeof v==="string"&&v.trim())||!Number.isFinite(Number(b.latitude))||!Number.isFinite(Number(b.longitude))||Number(b.latitude)<-90||Number(b.latitude)>90||Number(b.longitude)<-180||Number(b.longitude)>180)return res.status(400).json({error:"Provide asset code, name, category, location and valid coordinates."});
  const r=await pool.query("INSERT INTO assets (asset_code,name,category,status,location,latitude,longitude,description) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",[b.asset_code.trim(),b.name.trim(),b.category.trim(),b.status||"Operational",b.location.trim(),Number(b.latitude),Number(b.longitude),b.description||""]);
  res.status(201).json(r.rows[0]);
}));
app.put("/api/assets/:id", asyncRoute(async (req,res)=>{
  const b=req.body;const r=await pool.query("UPDATE assets SET name=$1,category=$2,status=$3,location=$4,latitude=$5,longitude=$6,description=$7,updated_at=NOW() WHERE id=$8 RETURNING *",[b.name,b.category,b.status,b.location,Number(b.latitude),Number(b.longitude),b.description||"",req.params.id]);
  if(!r.rowCount)return res.status(404).json({error:"Asset not found"});res.json(r.rows[0]);
}));
app.delete("/api/assets/:id", asyncRoute(async (req,res)=>{const r=await pool.query("DELETE FROM assets WHERE id=$1 RETURNING id",[req.params.id]);if(!r.rowCount)return res.status(404).json({error:"Asset not found"});res.status(204).end();}));
app.get("/api/inspections", asyncRoute(async (_req,res)=>{const r=await pool.query("SELECT i.*,a.asset_code,a.name AS asset_name FROM inspections i JOIN assets a ON a.id=i.asset_id ORDER BY inspected_at DESC LIMIT 100");res.json(r.rows);}));
app.post("/api/inspections", asyncRoute(async (req,res)=>{
  const b=req.body;if(!b.asset_id||!b.inspector||!["Good","Needs Attention","Critical"].includes(b.condition))return res.status(400).json({error:"Select an asset, inspector and valid condition."});
  const r=await pool.query("INSERT INTO inspections (asset_id,inspector,condition,notes) VALUES ($1,$2,$3,$4) RETURNING *",[b.asset_id,b.inspector.trim(),b.condition,b.notes||""]);res.status(201).json(r.rows[0]);
}));
app.get("/api/dashboard", asyncRoute(async (_req,res)=>{
  const [totals,categories,recent]=await Promise.all([
    pool.query("SELECT COUNT(*)::int AS total,COUNT(*) FILTER (WHERE status='Operational')::int AS operational,COUNT(*) FILTER (WHERE status='Maintenance')::int AS maintenance,COUNT(*) FILTER (WHERE status='Inspection Due')::int AS due FROM assets"),
    pool.query("SELECT category,COUNT(*)::int AS count FROM assets GROUP BY category ORDER BY count DESC"),
    pool.query("SELECT id,asset_code,name,status,location,updated_at FROM assets ORDER BY updated_at DESC LIMIT 5")
  ]);res.json({...totals.rows[0],categories:categories.rows,recent:recent.rows});
}));
app.use((err,_req,res,_next)=>{console.error(err);if(err.code==="23505")return res.status(409).json({error:"Asset code already exists."});res.status(500).json({error:"Internal server error"});});
const port=Number(process.env.PORT||5000);
initializeDatabase().then(()=>app.listen(port,"0.0.0.0",()=>console.log("GISFY API listening on "+port))).catch(e=>{console.error("Database initialization failed",e);process.exit(1);});
process.on("SIGTERM",async()=>{await pool.end();process.exit(0);});
