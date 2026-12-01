const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
module.exports=async()=>{
 const root=path.resolve(__dirname,'..');
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
 const server=http.createServer((req,res)=>{
  let pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname.startsWith('/bobert-paulson/'))pathname=pathname.slice('/bobert-paulson'.length);
  const file=path.resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(error,body)=>{if(error)res.writeHead(404).end();else{res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');res.end(body)}});
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return {origin:`http://127.0.0.1:${server.address().port}`,close:()=>server.close()};
};
