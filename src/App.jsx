import { useState, useRef, useEffect } from "react";

const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Nunito:wght@300;400;600;700&family=Dancing+Script:wght@500;700&display=swap";
document.head.appendChild(fontLink);

// ── Decorative components ─────────────────────────────────────────────────────
function Sparkle({ s }) {
  return <div style={{ position:"absolute", width:s.size, height:s.size, borderRadius:"50%", background:s.color, boxShadow:`0 0 ${s.glow} ${s.color}`, animation:`sparkleFloat ${s.dur}s ease-in-out infinite`, animationDelay:s.delay, left:s.left, top:s.top, opacity:0, pointerEvents:"none" }} />;
}
function Petal({ s }) {
  return <div style={{ position:"absolute", width:s.size, height:s.size, background:s.color, borderRadius:"50% 0 50% 0", animation:`petalDrift ${s.dur}s linear infinite`, animationDelay:s.delay, left:s.left, top:"-20px", opacity:0.5, pointerEvents:"none", transform:`rotate(${s.rot}deg)` }} />;
}
function FloralCorner({ pos }) {
  const iR = pos==="tr"||pos==="br", iB = pos==="bl"||pos==="br";
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" style={{ position:"absolute", [iB?"bottom":"top"]:0, [iR?"right":"left"]:0, transform:`scale(${iR?-1:1},${iB?-1:1})`, opacity:0.4, pointerEvents:"none" }}>
      <g fill="none">
        <path d="M8 72 Q18 45 36 28" stroke="#e8a4c0" strokeWidth="1.4" strokeLinecap="round"/>
        <path d="M8 72 Q28 55 50 50" stroke="#c9b4e8" strokeWidth="1.1" strokeLinecap="round"/>
        {[0,60,120,180,240,300].map((a,i)=><ellipse key={i} cx={36+5*Math.cos(a*Math.PI/180)} cy={28+5*Math.sin(a*Math.PI/180)} rx="3.5" ry="2" fill={i%2===0?"#f5c2d8":"#e8b4f0"} transform={`rotate(${a} ${36+5*Math.cos(a*Math.PI/180)} ${28+5*Math.sin(a*Math.PI/180)})`}/>)}
        <circle cx="36" cy="28" r="2.5" fill="#ffd6e8"/>
        {[0,72,144,216,288].map((a,i)=><ellipse key={i} cx={50+4*Math.cos(a*Math.PI/180)} cy={50+4*Math.sin(a*Math.PI/180)} rx="3" ry="1.8" fill={i%2===0?"#d4b8f0":"#f0c4d8"} transform={`rotate(${a} ${50+4*Math.cos(a*Math.PI/180)} ${50+4*Math.sin(a*Math.PI/180)})`}/>)}
        <circle cx="50" cy="50" r="2" fill="#ffe0f0"/>
        <circle cx="22" cy="40" r="1.2" fill="#f5c2d8" opacity="0.8"/>
        <path d="M16 60 Q24 50 30 53 Q24 60 16 60Z" fill="#b8e8d0" opacity="0.6"/>
      </g>
    </svg>
  );
}

const IMAGE_STYLES = [
  { id:"chibi",    label:"Chibi",        emoji:"🌸", desc:"Imut & mungil",      prompt:"chibi anime style, cute big eyes, small body, pastel colors, kawaii" },
  { id:"anime",    label:"Anime",        emoji:"✨", desc:"Klasik anime",        prompt:"anime art style, beautiful detailed, soft shading, manga inspired" },
  { id:"watercolor",label:"Watercolor",  emoji:"🎨", desc:"Cat air lembut",      prompt:"watercolor painting style, soft brushstrokes, pastel dreamy, artistic" },
  { id:"sketch",   label:"Sketch",       emoji:"✏️", desc:"Sketsa tangan",       prompt:"pencil sketch style, hand drawn, delicate lines, black and white with pink accents" },
  { id:"sticker",  label:"Sticker",      emoji:"💝", desc:"Gaya stiker lucu",    prompt:"cute sticker style, thick outline, vibrant colors, kawaii character" },
  { id:"fairytale",label:"Dongeng",      emoji:"🏰", desc:"Cerita dongeng",      prompt:"fairytale illustration style, magical, dreamy, soft fantasy art, storybook" },
];

export default function App() {
  const [tab, setTab] = useState("curhat");
  // Curhat state
  const [problem, setProblem] = useState("");
  const [motivation, setMotivation] = useState("");
  const [solutions, setSolutions] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatRevealed, setChatRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef(null);
  // Image state
  const [imgPrompt, setImgPrompt] = useState("");
  const [selectedStyle, setSelectedStyle] = useState("chibi");
  const [generatedImg, setGeneratedImg] = useState(null);
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState("");

  const sparkles = Array.from({length:16},(_,i)=>({ size:`${4+Math.random()*7}px`, color:["#f5c2d8","#c9b4e8","#ffd6b8","#b8d4f8","#e8c4f0"][i%5], glow:`${5+Math.random()*7}px`, dur:3+Math.random()*4, delay:`${Math.random()*4}s`, left:`${Math.random()*100}%`, top:`${Math.random()*100}%` }));
  const petals = Array.from({length:7},(_,i)=>({ size:`${5+Math.random()*8}px`, color:["#f5c2d8cc","#e8c4f0cc","#ffd6b8cc"][i%3], dur:8+Math.random()*6, delay:`${Math.random()*6}s`, left:`${Math.random()*100}%`, rot:Math.random()*360 }));

  // ── Curhat: call backend /api/chat ─────────────────────────────────────────
  const generateResponse = async (text) => {
    if (!text.trim()) return;
    setChatLoading(true); setChatRevealed(false); setMotivation(""); setSolutions([]);
    try {
      const res = await fetch("/api/chat", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          system: `Kamu adalah Kantong Mama — teman curhat yang hangat, bijak, dan penuh kasih sayang dari KehedLabs.
Tugasmu: Baca curahan hati pengguna, lalu berikan respons dalam format JSON berikut TANPA teks apapun di luar JSON:
{
  "motivasi": "Kalimat motivasi pendek yang puitis, emosional, menyentuh hati. Maksimal 25 kata. Bahasa Indonesia. Gaya viral TikTok/Instagram. Jangan toxic positif.",
  "solusi": [
    "Langkah nyata pertama — spesifik dan relevan langsung dengan masalahnya",
    "Langkah nyata kedua",
    "Langkah nyata ketiga"
  ]
}
Aturan: Bahasa Indonesia. Motivasi puitis & lembut. Solusi praktis & relevan. Nada sahabat dewasa & bijak. HANYA JSON.`,
          messages:[{ role:"user", content:`Curhatanku: ${text}` }],
        }),
      });
      const data = await res.json();
      const raw = data.content?.[0]?.text?.trim() || "";
      const clean = raw.replace(/```json|```/g,"").trim();
      const parsed = JSON.parse(clean);
      setMotivation(parsed.motivasi || fallbackMotivasi());
      setSolutions(parsed.solusi || fallbackSolusi());
      setTimeout(()=>setChatRevealed(true),100);
    } catch {
      setMotivation(fallbackMotivasi());
      setSolutions(fallbackSolusi());
      setTimeout(()=>setChatRevealed(true),100);
    } finally { setChatLoading(false); }
  };

  // ── Image generation: call backend /api/imagine ───────────────────────────
  const generateImage = async () => {
    if (!imgPrompt.trim()) return;
    setImgLoading(true); setGeneratedImg(null); setImgError("");
    const style = IMAGE_STYLES.find(s=>s.id===selectedStyle);
    const fullPrompt = `${style.prompt}, ${imgPrompt}, high quality, detailed, beautiful illustration`;
    try {
const encodedPrompt = encodeURIComponent(imgPrompt + ", anime style, high quality, detailed");
const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=512&height=512&nologo=true&model=flux&seed=${Date.now()}`;

const res = await fetch(imageUrl);
if (!res.ok) throw new Error("Gagal generate gambar");
const blob = await res.blob();
if (blob.size < 100) throw new Error("Gambar kosong, coba lagi");
const url = URL.createObjectURL(blob);
setGeneratedImg(url);
  method:"POST", headers:{"Content-Type":"application/json"},
  body: JSON.stringify({ prompt: fullPrompt }),
});
const contentType = res.headers.get("content-type") || "";
if (contentType.includes("application/json")) {
  const data = await res.json();
  if (data.error) throw new Error(data.error);
}
const blob = await res.blob();
if (blob.size < 100) throw new Error("Gambar kosong, coba lagi");
const url = URL.createObjectURL(blob);
setGeneratedImg(url);
    } catch(e) {
      setImgError("Gagal membuat gambar. Coba lagi ya 🌸");
    } finally { setImgLoading(false); }
  };

  const shareWhatsApp = () => {
    if (!generatedImg) return;
    const text = encodeURIComponent(`✨ Dibuat dengan Cinta\n\n"${imgPrompt}"\n\nKehedLabs ©2026`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const downloadImg = () => {
    if (!generatedImg) return;
    const a = document.createElement("a");
    a.href = generatedImg;
    a.download = "kantong-mama.png";
    a.click();
  };

  const handleCopy = () => {
    if (!motivation) return;
    navigator.clipboard.writeText(`"${motivation}"\n\n✦ Langkah Nyata:\n${solutions.map((s,i)=>`${i+1}. ${s}`).join("\n")}\n\KehedLabs ©2026`);
    setCopied(true); setTimeout(()=>setCopied(false),2000);
  };

  const handleDownloadCard = () => {
    if (!motivation) return;
    const canvas = document.createElement("canvas");
    canvas.width=1080; canvas.height=1920;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0,0,1080,1920);
    grad.addColorStop(0,"#fce4f3"); grad.addColorStop(0.35,"#ede0f8"); grad.addColorStop(0.7,"#fdeee4"); grad.addColorStop(1,"#e4ecfd");
    ctx.fillStyle=grad; ctx.fillRect(0,0,1080,1920);
    const orb=(x,y,r,c)=>{ const g=ctx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,c+"55"); g.addColorStop(1,c+"00"); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); };
    orb(200,400,420,"#f5c2d8"); orb(900,1500,480,"#c9b4e8"); orb(540,960,320,"#ffd6b8");
    ctx.textAlign="center"; ctx.font="300 28px Arial,sans-serif"; ctx.fillStyle="#c4a8c4"; ctx.fillText("✦  PESAN DARI KANTONG MAMA  ✦",540,300);
    ctx.strokeStyle="#e8a4c066"; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(280,325); ctx.lineTo(800,325); ctx.stroke();
    ctx.shadowColor="#e8a4c0"; ctx.shadowBlur=25; ctx.fillStyle="#4a2a4a";
    const fs=motivation.length>60?62:72; ctx.font=`300 italic ${fs}px Georgia,serif`;
    const words=`"${motivation}"`.split(" "); const lines=[]; let cur="";
    for(const w of words){ const t=cur?cur+" "+w:w; if(ctx.measureText(t).width>860&&cur){lines.push(cur);cur=w;}else cur=t; } lines.push(cur);
    const lh=fs*1.55; let sy=500; lines.forEach((l,i)=>ctx.fillText(l,540,sy+i*lh));
    const ay=sy+lines.length*lh+60; ctx.shadowBlur=0;
    ctx.strokeStyle="#e8a4c066"; ctx.beginPath(); ctx.moveTo(240,ay); ctx.lineTo(840,ay); ctx.stroke();
    ctx.font="300 26px Arial,sans-serif"; ctx.fillStyle="#c4a8c4"; ctx.fillText("✦  LANGKAH NYATA  ✦",540,ay+50);
    ctx.font="400 36px Arial,sans-serif"; ctx.fillStyle="#6a4a6a"; ctx.textAlign="left";
    solutions.forEach((sol,idx)=>{ const ls=[]; let lc=`🌸  ${sol}`; const ws=lc.split(" "); let ll=""; for(const w of ws){ const t=ll?ll+" "+w:w; if(ctx.measureText(t).width>820&&ll){ls.push(ll);ll=w;}else ll=t; } ls.push(ll); ls.forEach((l,li)=>ctx.fillText(l,130,ay+110+idx*120+li*45)); });
    ctx.textAlign="center"; ctx.font="italic 500 34px Georgia,serif"; ctx.fillStyle="#c4a8c4"; ctx.fillText("KehedLabs ©2026",540,1840);
    const link=document.createElement("a"); link.download="kantong-mama.png"; link.href=canvas.toDataURL("image/png"); link.click();
  };

  function fallbackMotivasi() {
    return ["Kamu tidak terlalu banyak. Kamu hanya terlalu istimewa untuk orang yang salah.","Hati yang lembut pun bisa melewati badai.","Memulihkan diri itu tidak selalu lurus, tapi kamu masih bergerak maju."][Math.floor(Math.random()*3)];
  }
  function fallbackSolusi() {
    return ["Luangkan waktu 10 menit hari ini hanya untuk dirimu sendiri.","Tuliskan perasaanmu di jurnal untuk melepaskan beban pikiran.","Ceritakan kepada satu orang yang kamu percaya."];
  }

  useEffect(()=>{
    const s=document.createElement("style");
    s.textContent=`
      @keyframes sparkleFloat{0%{opacity:0;transform:translateY(0) scale(.5)}20%{opacity:.9}80%{opacity:.7}100%{opacity:0;transform:translateY(-60px) scale(1.2)}}
      @keyframes petalDrift{0%{opacity:0;transform:translateY(-20px) rotate(0deg)}10%{opacity:.6}90%{opacity:.4}100%{opacity:0;transform:translateY(110vh) rotate(360deg)}}
      @keyframes floatCard{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
      @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
      @keyframes pulseGlow{0%,100%{box-shadow:0 0 20px #e8a4c066,0 0 40px #c9b4e844}50%{box-shadow:0 0 35px #e8a4c099,0 0 60px #c9b4e866}}
      @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
      @keyframes shimmer{0%{background-position:-200% center}100%{background-position:200% center}}
      @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
      .fadeUp{animation:fadeUp .8s cubic-bezier(.22,1,.36,1) forwards}
      .card-float{animation:floatCard 5s ease-in-out infinite}
      .pulse-glow{animation:pulseGlow 3s ease-in-out infinite}
      textarea:focus,input:focus{outline:none}
      textarea::placeholder,input::placeholder{color:#c4a8c4;font-style:italic}
      button{cursor:pointer;transition:all .2s ease}
      button:hover{filter:brightness(1.05);transform:translateY(-1px)}
      button:active{transform:translateY(0)}
      .style-card:hover{transform:translateY(-3px);box-shadow:0 8px 24px rgba(200,140,200,0.3)}
      .style-card.active{border-color:#e8a4c0 !important;background:rgba(232,164,192,0.15) !important}
    `;
    document.head.appendChild(s);
    return ()=>document.head.removeChild(s);
  },[]);

  const btnStyle = (active) => ({
    flex:1, padding:"13px 20px", borderRadius:"50px", border:"none", fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:"14px", letterSpacing:"0.05em",
    background: active ? "linear-gradient(135deg,#e8a4c0,#c9b4e8)" : "rgba(255,255,255,0.5)",
    color: active ? "#fff" : "#b089b0",
    boxShadow: active ? "0 6px 20px rgba(200,140,200,0.35)" : "none",
    backdropFilter:"blur(10px)",
  });

  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(135deg,#fce4f3 0%,#ede0f8 35%,#fdeee4 70%,#e4ecfd 100%)", fontFamily:"'Nunito',sans-serif", position:"relative", overflow:"hidden", display:"flex", flexDirection:"column", alignItems:"center", paddingBottom:"60px" }}>
      {sparkles.map((s,i)=><Sparkle key={i} s={s}/>)}
      {petals.map((p,i)=><Petal key={i} s={p}/>)}
      <div style={{position:"fixed",top:"-150px",left:"-100px",width:"500px",height:"500px",borderRadius:"50%",background:"radial-gradient(circle,#f5c2d866 0%,transparent 70%)",filter:"blur(40px)",pointerEvents:"none"}}/>
      <div style={{position:"fixed",bottom:"-100px",right:"-100px",width:"600px",height:"600px",borderRadius:"50%",background:"radial-gradient(circle,#c9b4e866 0%,transparent 70%)",filter:"blur(50px)",pointerEvents:"none"}}/>

      {/* ── Header ── */}
      <div style={{textAlign:"center",padding:"44px 20px 28px",position:"relative",zIndex:10}}>
        <span style={{fontSize:"11px",letterSpacing:"0.3em",color:"#b89ab8",fontWeight:300,textTransform:"uppercase"}}>✦ dibuat dengan cinta ✦</span>
        <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"clamp(38px,7vw,62px)",fontWeight:700,color:"#5a3a5a",margin:"6px 0 0",lineHeight:1.1,letterSpacing:"-0.01em"}}>
          Kantong<span style={{fontStyle:"italic",color:"#c080b0",fontWeight:400}}> Mama</span>
        </h1>
        <p style={{color:"#b89ab8",fontSize:"13px",fontWeight:300,marginTop:"6px",letterSpacing:"0.1em"}}>
          tempat curhat, tempat pulang 🌸
        </p>
      </div>

      {/* ── Tab switcher ── */}
      <div style={{display:"flex",gap:"10px",padding:"0 20px",marginBottom:"28px",width:"100%",maxWidth:"480px",boxSizing:"border-box",position:"relative",zIndex:10}}>
        <button style={btnStyle(tab==="curhat")} onClick={()=>setTab("curhat")}>💬 Curhatan</button>
        <button style={btnStyle(tab==="image")}  onClick={()=>setTab("image")}>🎨 Bikin Gambar</button>
      </div>

      {/* ══════════════════════════════════════════
          TAB: CURHAT
      ══════════════════════════════════════════ */}
      {tab==="curhat" && (
        <div style={{width:"100%",maxWidth:"560px",padding:"0 20px",boxSizing:"border-box",position:"relative",zIndex:10,display:"flex",flexDirection:"column",gap:"16px"}}>
          {/* Input box */}
          <div style={{background:"rgba(255,255,255,0.65)",backdropFilter:"blur(20px)",borderRadius:"28px",border:"1px solid rgba(232,164,192,0.35)",padding:"24px",boxShadow:"0 8px 40px rgba(200,150,200,0.15),inset 0 1px 0 rgba(255,255,255,0.8)"}}>
            <textarea value={problem} onChange={e=>setProblem(e.target.value)} placeholder="Ceritakan apa yang sedang kamu rasakan..." rows={4}
              style={{width:"100%",background:"transparent",border:"none",resize:"none",fontFamily:"'Playfair Display',serif",fontSize:"17px",fontWeight:400,color:"#5a3a5a",lineHeight:1.75,boxSizing:"border-box"}}/>
            <div style={{display:"flex",justifyContent:"flex-end",marginTop:"8px"}}>
              <span style={{fontSize:"12px",color:"#c4a8c4"}}>{problem.length} / 500</span>
            </div>
          </div>

          {/* Buttons */}
          <div style={{display:"flex",gap:"12px"}}>
            <button onClick={()=>generateResponse(problem)} disabled={chatLoading||!problem.trim()}
              style={{flex:1,padding:"16px 24px",borderRadius:"50px",border:"none",background:chatLoading||!problem.trim()?"rgba(200,170,200,0.4)":"linear-gradient(135deg,#e8a4c0,#c9b4e8,#f0c4a0)",color:"#fff",fontSize:"15px",fontFamily:"'Nunito',sans-serif",fontWeight:700,letterSpacing:"0.05em",boxShadow:problem.trim()&&!chatLoading?"0 8px 30px rgba(200,140,200,0.4)":"none",display:"flex",alignItems:"center",justifyContent:"center",gap:"8px"}}>
              {chatLoading ? (<><div style={{width:"16px",height:"16px",border:"2px solid rgba(255,255,255,0.4)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .8s linear infinite"}}/><span>Mama sedang berpikir...</span></>) : (<><span>✦</span> Berikan Aku Jawabannya</>)}
            </button>
            {motivation && <button onClick={()=>generateResponse(problem)} title="Coba jawaban lain" style={{padding:"16px 20px",borderRadius:"50px",border:"1px solid rgba(200,160,200,0.4)",background:"rgba(255,255,255,0.6)",color:"#b089b0",fontSize:"18px",backdropFilter:"blur(10px)"}}>↻</button>}
          </div>

          {/* Response Card */}
          {chatLoading && (
            <div style={{borderRadius:"28px",background:"rgba(255,255,255,0.4)",backdropFilter:"blur(10px)",height:"200px",display:"flex",alignItems:"center",justifyContent:"center",border:"1px solid rgba(232,164,192,0.3)"}}>
              <div style={{textAlign:"center"}}>
                <div style={{width:"28px",height:"28px",border:"3px solid rgba(200,140,200,0.3)",borderTopColor:"#e8a4c0",borderRadius:"50%",animation:"spin .9s linear infinite",margin:"0 auto 12px"}}/>
                <p style={{fontFamily:"'Playfair Display',serif",fontStyle:"italic",color:"#b89ab8",fontSize:"15px"}}>merangkai kata untukmu...</p>
              </div>
            </div>
          )}

          {motivation && !chatLoading && (
            <div ref={cardRef} className="card-float pulse-glow" style={{borderRadius:"28px",background:"linear-gradient(145deg,#fce4f3,#ede0f8 40%,#fdeee4 75%,#e4ecfd)",border:"1px solid rgba(232,164,192,0.4)",overflow:"hidden",position:"relative",padding:"28px 28px 24px"}}>
              <FloralCorner pos="tl"/><FloralCorner pos="tr"/><FloralCorner pos="bl"/><FloralCorner pos="br"/>
              <div style={{position:"absolute",top:"-30%",left:"-20%",width:"70%",height:"70%",borderRadius:"50%",background:"radial-gradient(circle,#f5c2d833 0%,transparent 70%)",filter:"blur(20px)",pointerEvents:"none"}}/>
              <div style={{textAlign:"center",marginBottom:"16px",position:"relative",zIndex:2}}>
                <span style={{fontSize:"9px",letterSpacing:"0.3em",color:"#c4a8c4",textTransform:"uppercase",fontWeight:300}}>✦ pesan untukmu ✦</span>
                <div style={{width:"40px",height:"1px",background:"linear-gradient(90deg,transparent,#e8a4c0,transparent)",margin:"6px auto 0"}}/>
              </div>
              <div className={chatRevealed?"fadeUp":""} style={{opacity:chatRevealed?1:0,position:"relative",zIndex:2,textAlign:"center",marginBottom:"20px"}}>
                <p style={{fontFamily:"'Playfair Display',serif",fontSize:"clamp(16px,4.5vw,19px)",fontWeight:400,fontStyle:"italic",color:"#4a2a4a",lineHeight:1.8,margin:0,textShadow:"0 0 30px rgba(232,164,192,0.5)"}}>
                  "{motivation}"
                </p>
              </div>
              {solutions.length>0 && (<>
                <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"14px",position:"relative",zIndex:2}}>
                  <div style={{flex:1,height:"1px",background:"linear-gradient(90deg,transparent,#e8a4c055)"}}/>
                  <span style={{fontSize:"9px",color:"#c4a8c4",letterSpacing:"0.2em",fontWeight:300,whiteSpace:"nowrap"}}>✦ langkah nyata ✦</span>
                  <div style={{flex:1,height:"1px",background:"linear-gradient(90deg,#e8a4c055,transparent)"}}/>
                </div>
                <div className={chatRevealed?"fadeUp":""} style={{opacity:chatRevealed?1:0,animationDelay:"0.3s",position:"relative",zIndex:2}}>
                  {solutions.map((sol,i)=>(
                    <div key={i} style={{display:"flex",gap:"10px",marginBottom:"10px",alignItems:"flex-start"}}>
                      <span style={{fontSize:"13px",lineHeight:1.6,flexShrink:0}}>🌸</span>
                      <p style={{fontFamily:"'Nunito',sans-serif",fontSize:"clamp(12px,3.2vw,13px)",fontWeight:400,color:"#6a4a6a",lineHeight:1.65,margin:0}}>{sol}</p>
                    </div>
                  ))}
                </div>
              </>)}
              <div style={{textAlign:"center",marginTop:"16px",position:"relative",zIndex:2}}>
                <div style={{width:"40px",height:"1px",background:"linear-gradient(90deg,transparent,#e8a4c0,transparent)",margin:"0 auto 6px"}}/>
                <span style={{fontFamily:"'Dancing Script',cursive",fontSize:"13px",color:"#c4a8c4"}}>KehedLabs ©2026</span>
              </div>
            </div>
          )}

          {/* Action buttons */}
          {motivation && !chatLoading && (
            <div style={{display:"flex",gap:"10px",flexWrap:"wrap",justifyContent:"center"}}>
              <button onClick={()=>{ const text = encodeURIComponent(`"${motivation}"\n\n✦ Langkah Nyata:\n${solutions.map((s,i)=>`${i+1}. ${s}`).join("\n")}\n\nkehedlabs`); window.open(`https://wa.me/?text=${text}`,"_blank"); }}
  style={{padding:"12px 22px",borderRadius:"50px",border:"none",background:"linear-gradient(135deg,#25D366,#128C7E)",color:"#fff",fontSize:"13px",fontFamily:"'Nunito',sans-serif",fontWeight:600,boxShadow:"0 6px 20px rgba(37,211,102,0.35)",display:"flex",alignItems:"center",gap:"6px"}}>
  <span style={{fontSize:"16px"}}>💬</span> Share WhatsApp
</button>
              <button onClick={handleDownloadCard} style={{padding:"12px 22px",borderRadius:"50px",border:"none",background:"linear-gradient(135deg,#e8a4c0,#c9b4e8)",color:"#fff",fontSize:"13px",fontFamily:"'Nunito',sans-serif",fontWeight:600,boxShadow:"0 6px 20px rgba(200,140,200,0.35)",display:"flex",alignItems:"center",gap:"6px"}}>⬇ Unduh PNG</button>
              <button onClick={handleCopy} style={{padding:"12px 22px",borderRadius:"50px",border:"1px solid rgba(200,160,200,0.5)",background:"rgba(255,255,255,0.7)",backdropFilter:"blur(10px)",color:copied?"#b089b0":"#a070a0",fontSize:"13px",fontFamily:"'Nunito',sans-serif",fontWeight:600,display:"flex",alignItems:"center",gap:"6px"}}>{copied?"✓ Tersalin!":"⎘ Salin Teks"}</button>
            </div>
          )}

          {!motivation && !chatLoading && (
            <div style={{textAlign:"center",padding:"20px 0",opacity:0.7}}>
              <div style={{fontSize:"36px",marginBottom:"10px"}}>🌸</div>
              <p style={{fontFamily:"'Playfair Display',serif",fontSize:"17px",fontWeight:400,fontStyle:"italic",color:"#b89ab8"}}>Ceritakan isi hatimu...</p>
              <p style={{fontSize:"13px",color:"#c4a8c4",fontWeight:300,marginTop:"6px"}}>Mama siap mendengar 💕</p>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          TAB: IMAGE GENERATOR
      ══════════════════════════════════════════ */}
      {tab==="image" && (
        <div style={{width:"100%",maxWidth:"560px",padding:"0 20px",boxSizing:"border-box",position:"relative",zIndex:10,display:"flex",flexDirection:"column",gap:"16px"}}>

          {/* Style picker */}
          <div style={{background:"rgba(255,255,255,0.65)",backdropFilter:"blur(20px)",borderRadius:"28px",border:"1px solid rgba(232,164,192,0.35)",padding:"20px",boxShadow:"0 8px 40px rgba(200,150,200,0.15)"}}>
            <p style={{fontFamily:"'Nunito',sans-serif",fontSize:"12px",letterSpacing:"0.2em",color:"#c4a8c4",textTransform:"uppercase",fontWeight:600,margin:"0 0 14px"}}>✦ Pilih Gaya Gambar</p>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"10px"}}>
              {IMAGE_STYLES.map(style=>(
                <div key={style.id} className={`style-card${selectedStyle===style.id?" active":""}`}
                  onClick={()=>setSelectedStyle(style.id)}
                  style={{padding:"12px 8px",borderRadius:"16px",border:`1px solid ${selectedStyle===style.id?"#e8a4c0":"rgba(200,160,200,0.25)"}`,background:selectedStyle===style.id?"rgba(232,164,192,0.15)":"rgba(255,255,255,0.5)",textAlign:"center",cursor:"pointer",transition:"all .25s ease"}}>
                  <div style={{fontSize:"22px",marginBottom:"4px"}}>{style.emoji}</div>
                  <div style={{fontFamily:"'Nunito',sans-serif",fontSize:"12px",fontWeight:700,color:"#5a3a5a"}}>{style.label}</div>
                  <div style={{fontFamily:"'Nunito',sans-serif",fontSize:"10px",color:"#b89ab8",marginTop:"2px"}}>{style.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Prompt input */}
          <div style={{background:"rgba(255,255,255,0.65)",backdropFilter:"blur(20px)",borderRadius:"28px",border:"1px solid rgba(232,164,192,0.35)",padding:"20px",boxShadow:"0 8px 40px rgba(200,150,200,0.15)"}}>
            <p style={{fontFamily:"'Nunito',sans-serif",fontSize:"12px",letterSpacing:"0.2em",color:"#c4a8c4",textTransform:"uppercase",fontWeight:600,margin:"0 0 12px"}}>✦ Deskripsikan Gambarmu</p>
            <textarea value={imgPrompt} onChange={e=>setImgPrompt(e.target.value)} placeholder="Contoh: perempuan cantik menangis di bawah hujan, bulan purnama..." rows={3}
              style={{width:"100%",background:"transparent",border:"none",resize:"none",fontFamily:"'Playfair Display',serif",fontSize:"16px",color:"#5a3a5a",lineHeight:1.7,boxSizing:"border-box"}}/>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:"8px"}}>
              <span style={{fontSize:"11px",color:"#c4a8c4",fontStyle:"italic"}}>Gaya: {IMAGE_STYLES.find(s=>s.id===selectedStyle)?.label}</span>
              <span style={{fontSize:"12px",color:"#c4a8c4"}}>{imgPrompt.length} / 300</span>
            </div>
          </div>

          {/* Generate button */}
          <button onClick={generateImage} disabled={imgLoading||!imgPrompt.trim()}
            style={{padding:"16px 24px",borderRadius:"50px",border:"none",background:imgLoading||!imgPrompt.trim()?"rgba(200,170,200,0.4)":"linear-gradient(135deg,#e8a4c0,#c9b4e8,#f0c4a0)",color:"#fff",fontSize:"15px",fontFamily:"'Nunito',sans-serif",fontWeight:700,letterSpacing:"0.05em",boxShadow:imgPrompt.trim()&&!imgLoading?"0 8px 30px rgba(200,140,200,0.4)":"none",display:"flex",alignItems:"center",justifyContent:"center",gap:"8px"}}>
            {imgLoading ? (<><div style={{width:"16px",height:"16px",border:"2px solid rgba(255,255,255,0.4)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .8s linear infinite"}}/><span>Sedang menggambar...</span></>) : (<><span>🎨</span> Buat Gambar</>)}
          </button>

          {/* Error */}
          {imgError && <div style={{background:"rgba(255,200,200,0.4)",borderRadius:"16px",padding:"14px 20px",textAlign:"center",color:"#c07070",fontSize:"14px",fontFamily:"'Nunito',sans-serif"}}>{imgError}</div>}

          {/* Generated image */}
          {imgLoading && (
            <div style={{borderRadius:"28px",background:"rgba(255,255,255,0.4)",backdropFilter:"blur(10px)",aspectRatio:"1",display:"flex",alignItems:"center",justifyContent:"center",border:"1px solid rgba(232,164,192,0.3)"}}>
              <div style={{textAlign:"center"}}>
                <div style={{fontSize:"40px",marginBottom:"12px",animation:"pulse 1.5s ease-in-out infinite"}}>🎨</div>
                <p style={{fontFamily:"'Playfair Display',serif",fontStyle:"italic",color:"#b89ab8",fontSize:"15px"}}>Mama sedang melukis untukmu...</p>
                <p style={{fontSize:"12px",color:"#c4a8c4",marginTop:"6px"}}>ini mungkin 15–30 detik ya 🌸</p>
              </div>
            </div>
          )}

          {generatedImg && !imgLoading && (
            <div className="fadeUp">
              <div style={{borderRadius:"28px",overflow:"hidden",border:"1px solid rgba(232,164,192,0.4)",boxShadow:"0 12px 40px rgba(200,140,200,0.25)",position:"relative"}}>
                <img src={generatedImg} alt="Generated" style={{width:"100%",display:"block"}}/>
                <div style={{position:"absolute",bottom:0,left:0,right:0,background:"linear-gradient(transparent,rgba(90,58,90,0.6))",padding:"20px 16px 14px",display:"flex",justifyContent:"space-between",alignItems:"flex-end"}}>
                  <span style={{fontFamily:"'Dancing Script',cursive",fontSize:"14px",color:"rgba(255,255,255,0.8)"}}>KehedLabs ©2026</span>
                </div>
              </div>

              {/* Share & download buttons */}
              <div style={{display:"flex",gap:"10px",marginTop:"14px",flexWrap:"wrap",justifyContent:"center"}}>
                <button onClick={downloadImg}
                  style={{padding:"13px 22px",borderRadius:"50px",border:"none",background:"linear-gradient(135deg,#e8a4c0,#c9b4e8)",color:"#fff",fontSize:"13px",fontFamily:"'Nunito',sans-serif",fontWeight:700,boxShadow:"0 6px 20px rgba(200,140,200,0.35)",display:"flex",alignItems:"center",gap:"7px"}}>
                  ⬇ Unduh Gambar
                </button>
                <button onClick={generateImage}
                  style={{padding:"13px 20px",borderRadius:"50px",border:"1px solid rgba(200,160,200,0.5)",background:"rgba(255,255,255,0.7)",backdropFilter:"blur(10px)",color:"#a070a0",fontSize:"14px",fontWeight:600}}>
                  ↻ Buat Ulang
                </button>
              </div>
              <p style={{textAlign:"center",fontSize:"11px",color:"#c4a8c4",marginTop:"8px",letterSpacing:"0.1em"}}>✦ simpan & bagikan karyamu ✦</p>
            </div>
          )}

          {!generatedImg && !imgLoading && !imgError && (
            <div style={{textAlign:"center",padding:"20px 0",opacity:0.7}}>
              <div style={{fontSize:"36px",marginBottom:"10px"}}>✨</div>
              <p style={{fontFamily:"'Playfair Display',serif",fontSize:"17px",fontWeight:400,fontStyle:"italic",color:"#b89ab8"}}>Deskripsikan imajinasimu...</p>
              <p style={{fontSize:"13px",color:"#c4a8c4",fontWeight:300,marginTop:"6px"}}>Mama akan melukiskannya untukmu 🎨</p>
            </div>
          )}
        </div>
      )}
      <div style={{textAlign:"center",padding:"20px 0 0",position:"relative",zIndex:10}}>
  <p style={{fontFamily:"'Dancing Script',cursive",fontSize:"13px",color:"#c4a8c4",letterSpacing:"0.1em"}}>
    Developed by KehedLabs - ver. 1.0.1
  </p>
</div>
    </div>
  );
}
