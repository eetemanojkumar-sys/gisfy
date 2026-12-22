import React, { useEffect, useState } from "react";
import "./style.css";

const blank = { asset_code:"",name:"",category:"Water",status:"Operational",location:"",latitude:"17.44",longitude:"78.38",description:"" };
const cls = s => String(s || "").toLowerCase().replaceAll(" ","-");

export default function App() {
  const [assets,setAssets]=useState([]);
  const [stats,setStats]=useState({total:0,operational:0,maintenance:0,due:0});
  const [inspections,setInspections]=useState([]);
  const [search,setSearch]=useState("");
  const [status,setStatus]=useState("All");
  const [selected,setSelected]=useState(null);
  const [modal,setModal]=useState("");
  const [form,setForm]=useState(blank);
  const [visit,setVisit]=useState({asset_id:"",inspector:"",condition:"Good",notes:""});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  async function api(path,options={}) {
    const r=await fetch(path,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});
    if(!r.ok){const body=await r.json().catch(()=>({}));throw new Error(body.error||"Request failed");}
    return r.status===204?null:r.json();
  }
  async function refresh() {
    try {
      const [a,d,i]=await Promise.all([
        api("/api/assets?search="+encodeURIComponent(search)+"&status="+encodeURIComponent(status)),
        api("/api/dashboard"),api("/api/inspections")
      ]);
      setAssets(a);setStats(d);setInspections(i);
      if(selected)setSelected(a.find(x=>x.id===selected.id)||null);
      setError("");
    } catch(e){setError(e.message);}
  }
  useEffect(()=>{refresh();},[search,status]);
  function add(){setForm(blank);setModal("asset");}
  function edit(a){setForm({...a});setModal("asset");}
  async function save(e){
    e.preventDefault();setBusy(true);
    try{
      const data={...form,latitude:Number(form.latitude),longitude:Number(form.longitude)};
      if(form.id)await api("/api/assets/"+form.id,{method:"PUT",body:JSON.stringify(data)});
      else await api("/api/assets",{method:"POST",body:JSON.stringify(data)});
      setModal("");await refresh();
    }catch(err){setError(err.message);}finally{setBusy(false);}
  }
  async function remove(a){
    if(!window.confirm("Delete "+a.asset_code+"? Related inspections will also be deleted."))return;
    try{await api("/api/assets/"+a.id,{method:"DELETE"});setSelected(null);await refresh();}catch(e){setError(e.message);}
  }
  async function record(e){
    e.preventDefault();setBusy(true);
    try{await api("/api/inspections",{method:"POST",body:JSON.stringify(visit)});setModal("");setVisit({asset_id:"",inspector:"",condition:"Good",notes:""});await refresh();}
    catch(err){setError(err.message);}finally{setBusy(false);}
  }
  const points=assets.map((a,i)=>({ ...a,x:55+((Number(a.longitude)-78.32)/.12)*475,y:45+((17.51-Number(a.latitude))/.1)*245,i }));
  return <div className="layout">
    <aside className="sidebar"><div className="logo"><span>G</span><div><b>GISFY</b><small>ASSET OPERATIONS</small></div></div><p className="nav-label">WORKSPACE</p><div className="nav active">▦　Overview</div><div className="nav" onClick={()=>document.getElementById("registry").scrollIntoView({behavior:"smooth"})}>⌖　Asset registry</div><div className="nav" onClick={()=>setModal("inspection")}>✓　Field inspections</div><div className="profile"><span>GO</span><div><b>GIS Operations</b><small>Workspace administrator</small></div></div></aside>
    <main className="main"><header><div><small className="eyebrow">OPERATIONS / OVERVIEW</small><h1>Asset operations</h1><p>Monitor infrastructure, manage assets and track field inspections.</p></div><div className="header-actions"><span className="online">● System operational</span><button className="primary" onClick={add}>＋ Add asset</button></div></header>
    {error&&<div className="error">{error}<button onClick={()=>setError("")}>×</button></div>}
    <section className="stats">{[["Total assets",stats.total,"Registered infrastructure","◈"],["Operational",stats.operational,"Currently in service","✓"],["Maintenance",stats.maintenance,"Requires maintenance","⚒"],["Inspection due",stats.due,"Needs field review","◷"]].map(x=><article className="stat" key={x[0]}><div><span>{x[0]}</span><b>{x[3]}</b></div><strong>{x[1]}</strong><small>{x[2]}</small></article>)}</section>
    <section className="overview"><article className="panel map"><div className="panel-head"><div><h2>Geospatial overview</h2><p>Asset distribution across the service area</p></div><span className="tag">LIVE DATA</span></div><div className="map-area"><div className="map-title">HYDERABAD · ASSET LOCATIONS</div><svg viewBox="0 0 600 340" role="img" aria-label="Schematic map of Hyderabad asset locations"><defs><pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#d9e4df" strokeWidth="1"/></pattern></defs><rect width="600" height="340" fill="#edf3ef"/><rect width="600" height="340" fill="url(#grid)"/><path d="M-10 270C120 210 150 310 280 220S470 140 620 180" fill="none" stroke="#b9d9e5" strokeWidth="18"/><path d="M-10 90C110 130 180 30 300 95S460 250 620 70M80 -10L170 350M390 -10L320 350M-10 190L610 240" fill="none" stroke="#fff" strokeWidth="6"/>{points.map(p=><g key={p.id} onClick={()=>setSelected(p)} style={{cursor:"pointer"}}><circle cx={Math.max(20,Math.min(580,p.x))} cy={Math.max(20,Math.min(320,p.y))} r={selected?.id===p.id?13:9} fill={p.status==="Operational"?"#15966a":p.status==="Maintenance"?"#df9a35":"#d45c58"} stroke="white" strokeWidth="3"/><text x={Math.max(20,Math.min(580,p.x))+12} y={Math.max(20,Math.min(320,p.y))-9} fontSize="10" fill="#344b52">{p.asset_code}</text></g>)}</svg><div className="legend"><span><i className="green"/>Operational</span><span><i className="orange"/>Maintenance</span><span><i className="red"/>Inspection due</span></div></div></article>
    <article className="panel detail"><div className="panel-head"><div><h2>Asset details</h2><p>{selected?selected.asset_code:"Select a map marker or table row"}</p></div></div>{selected?<><h3>{selected.name}</h3><p className="muted">{selected.category}</p><div className="details"><div>Status <b className={"pill "+cls(selected.status)}>{selected.status}</b></div><div>Location <b>{selected.location}</b></div><div>Latitude <b>{Number(selected.latitude).toFixed(5)}</b></div><div>Longitude <b>{Number(selected.longitude).toFixed(5)}</b></div></div><p className="description">{selected.description||"No description provided."}</p><button className="outline" onClick={()=>edit(selected)}>Edit asset</button> <button className="delete" onClick={()=>remove(selected)}>Delete</button></>:<div className="empty">⌖<p>Choose an asset to view its location, status and details.</p></div>}</article></section>
    <section className="panel registry" id="registry"><div className="panel-head"><div><h2>Asset registry</h2><p>Manage infrastructure records and current status</p></div><button className="outline" onClick={add}>＋ New asset</button></div><div className="tools"><input placeholder="Search assets, code or location..." value={search} onChange={e=>setSearch(e.target.value)}/><select value={status} onChange={e=>setStatus(e.target.value)}><option>All</option><option>Operational</option><option>Maintenance</option><option>Inspection Due</option></select><small>{assets.length} records</small></div><div className="table-wrap"><table><thead><tr><th>ASSET</th><th>CATEGORY</th><th>LOCATION</th><th>STATUS</th><th>UPDATED</th><th></th></tr></thead><tbody>{assets.map(a=><tr key={a.id} onClick={()=>setSelected(a)}><td><b>{a.name}</b><small>{a.asset_code}</small></td><td>{a.category}</td><td>{a.location}</td><td><span className={"pill "+cls(a.status)}>{a.status}</span></td><td>{new Date(a.updated_at).toLocaleDateString()}</td><td><button className="row-btn" onClick={e=>{e.stopPropagation();edit(a)}}>Edit</button></td></tr>)}{!assets.length&&<tr><td colSpan="6" className="empty-row">No matching assets found.</td></tr>}</tbody></table></div></section>
    <section className="panel inspections"><div className="panel-head"><div><h2>Recent field inspections</h2><p>Latest condition reports submitted by field teams</p></div><button className="outline" onClick={()=>setModal("inspection")}>＋ Record inspection</button></div>{inspections.length?inspections.slice(0,6).map(i=><div className="inspection" key={i.id}><span className="check">✓</span><div><b>{i.asset_name}</b><small>{i.asset_code} · {i.inspector}</small></div><span className={"pill "+cls(i.condition)}>{i.condition}</span><time>{new Date(i.inspected_at).toLocaleDateString()}</time></div>):<p className="empty-row">No inspections recorded yet.</p>}</section>
    <footer>GISFY Asset Operations <span>Infrastructure visibility · Field intelligence · Better decisions</span></footer></main>
    {modal&&<div className="backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal("")}}><section className="dialog"><div className="dialog-head"><div><h2>{modal==="asset"?(form.id?"Edit asset":"Register new asset"):"Record field inspection"}</h2><p>{modal==="asset"?"Add an infrastructure record to the GIS registry.":"Capture the latest field condition."}</p></div><button onClick={()=>setModal("")}>×</button></div>{modal==="asset"?<form onSubmit={save}><div className="form-grid"><label>Asset code<input required disabled={!!form.id} value={form.asset_code} onChange={e=>setForm({...form,asset_code:e.target.value})} placeholder="GIS-005"/></label><label>Asset name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["Water","Electrical","Roads","Drainage","Recreation","Buildings","Other"].map(x=><option key={x}>{x}</option>)}</select></label><label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{["Operational","Maintenance","Inspection Due"].map(x=><option key={x}>{x}</option>)}</select></label><label className="full">Location<input required value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label><label>Latitude<input type="number" step="any" min="-90" max="90" required value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/></label><label>Longitude<input type="number" step="any" min="-180" max="180" required value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/></label><label className="full">Description<textarea rows="3" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label></div><div className="form-actions"><button type="button" className="outline" onClick={()=>setModal("")}>Cancel</button><button className="primary" disabled={busy}>{busy?"Saving...":"Save asset"}</button></div></form>:<form onSubmit={record}><div className="form-grid"><label className="full">Asset<select required value={visit.asset_id} onChange={e=>setVisit({...visit,asset_id:e.target.value})}><option value="">Select asset</option>{assets.map(a=><option key={a.id} value={a.id}>{a.asset_code} — {a.name}</option>)}</select></label><label className="full">Inspector<input required value={visit.inspector} onChange={e=>setVisit({...visit,inspector:e.target.value})}/></label><label className="full">Condition<select value={visit.condition} onChange={e=>setVisit({...visit,condition:e.target.value})}>{["Good","Needs Attention","Critical"].map(x=><option key={x}>{x}</option>)}</select></label><label className="full">Notes<textarea rows="4" value={visit.notes} onChange={e=>setVisit({...visit,notes:e.target.value})}/></label></div><div className="form-actions"><button type="button" className="outline" onClick={()=>setModal("")}>Cancel</button><button className="primary" disabled={busy}>{busy?"Saving...":"Submit inspection"}</button></div></form>}</section></div>}
  </div>;
}
