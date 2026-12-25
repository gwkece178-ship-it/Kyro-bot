export const config = { maxDuration: 60 };

export default async function handler(req,res){
 res.setHeader("Access-Control-Allow-Origin","*");
 res.setHeader("Access-Control-Allow-Headers","Content-Type");
 if(req.method==="OPTIONS")return res.status(200).end();
 if(req.method!=="POST")return res.status(405).json({error:"POST only"});
 try{
  const {image}=req.body;
  if(!process.env.REPLICATE_API_TOKEN)
    return res.status(500).json({error:"TOKEN BELUM DISET DI VERCEL"});
  let r=await fetch("https://api.replicate.com/v1/models/nightmareai/real-esrgan/predictions",{
   method:"POST",
   headers:{
    "Authorization":"Bearer "+process.env.REPLICATE_API_TOKEN,
    "Content-Type":"application/json"
   },
   body:JSON.stringify({input:{image:image,scale:2}})
  });
  let data=await r.json();
  if(!r.ok)return res.status(500).json(data);

while (
  data.status === "starting" ||
  data.status === "processing"
) {
   await new Promise(s=>setTimeout(s,2000));
   r=await fetch(data.urls.get,{
    headers:{"Authorization":"Bearer "+process.env.REPLICATE_API_TOKEN}
   });
   data=await r.json();
  }
  if(data.status==="failed")
    return res.status(500).json({error:data.error||"AI gagal"});
  res.status(200).json({output:data.output});
 }catch(e){
  res.status(500).json({error:e.message});
 }
}
