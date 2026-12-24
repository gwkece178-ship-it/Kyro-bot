export default async function handler(req,res){
 res.setHeader("Access-Control-Allow-Origin","*");
 res.setHeader("Access-Control-Allow-Headers","Content-Type");
 if(req.method==="OPTIONS")return res.status(200).end();
 if(req.method!=="POST")return res.status(405).json({error:"POST only"});
 try{
  const {image}=req.body;
  const r=await fetch("https://api.replicate.com/v1/models/nightmareai/real-esrgan/predictions",{
   method:"POST",
   headers:{
    "Authorization":"Bearer "+process.env.REPLICATE_API_TOKEN,
    "Content-Type":"application/json",
    "Prefer":"wait"
   },
   body:JSON.stringify({input:{image:image,scale:2}})
  });
  const data=await r.json();
  if(!r.ok)return res.status(500).json(data);
  res.status(200).json({output:data.output});
 }catch(e){
  res.status(500).json({error:e.message});
 }
}
