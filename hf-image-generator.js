/* AI Image Studio — free public Hugging Face Space (Gradio API).
   This route does NOT use paid Inference Providers and does not require OAuth.
   Public ZeroGPU Spaces still have queue and daily usage limits.
*/
(() => {
  "use strict";

  const SPACE_ID = "mrfakename/Z-Image-Turbo";
  const API_NAME = "/generate_image";
  let busy = false;
  let downloadUrl = "";

  const styles = `
    #hf-image-generator{margin:22px 0;padding:20px;border:1px solid rgba(167,139,250,.38);border-radius:14px;background:linear-gradient(145deg,#211a32,#171322);color:#f5f1ff}
    #hf-image-generator h3{margin:0 0 8px;font-size:17px}
    #hf-image-generator .hf-gen-help{font-size:12px;color:#b8aecb;margin:0 0 16px}
    #hf-image-generator label{display:block;font-size:12px;font-weight:700;margin:10px 0 6px}
    #hf-image-generator select{width:100%;max-width:420px;padding:11px;border-radius:9px;background:#100d1c;color:#f5f1ff;border:1px solid #493b62}
    #hf-generate-image{margin-top:14px;border:0;border-radius:10px;padding:13px 20px;background:linear-gradient(100deg,#9b76ec,#7554cf);color:white;font-weight:800;cursor:pointer}
    #hf-generate-image:disabled{opacity:.55;cursor:wait}
    #hf-image-status{font-size:13px;color:#cfc5e2;margin-top:12px;white-space:pre-wrap}
    #hf-image-status.error{color:#ff9b9b}
    #hf-image-output{margin-top:16px}
    #hf-image-output img{display:block;max-width:100%;height:auto;max-height:760px;object-fit:contain;border-radius:12px;border:1px solid #493b62}
    #hf-download-image{display:inline-block;margin-top:10px;padding:10px 14px;border-radius:9px;background:#302647;color:#fff;text-decoration:none;font-weight:700}
    #hf-image-generator .hf-cost-note{font-size:11px;color:#a99fba;margin-top:12px}
  `;

  function addStyles(){
    if(document.getElementById("hf-image-generator-style"))return;
    const style=document.createElement("style");
    style.id="hf-image-generator-style";style.textContent=styles;document.head.appendChild(style);
  }

  function getPromptCards(){return [...document.querySelectorAll("#prompt-results .prompt-card")];}

  function renderVariationOptions(){
    const select=document.getElementById("hf-image-variation");if(!select)return;
    const cards=getPromptCards();const previous=select.value;
    select.innerHTML=cards.map((card,i)=>'<option value="'+i+'">Variasi '+(i+1)+'</option>').join("");
    if(cards.length&&Number(previous)<cards.length)select.value=previous;
    if(!cards.length)select.innerHTML='<option value="">Buat prompt terlebih dahulu</option>';
  }

  function setStatus(message,isError=false){
    const status=document.getElementById("hf-image-status");if(!status)return;
    status.textContent=message;status.classList.toggle("error",isError);
  }

  function getSelectedPrompt(){
    const card=getPromptCards()[Number(document.getElementById("hf-image-variation")?.value||0)];
    if(!card)return "";
    return card.querySelector("textarea")?.value.trim()||"";
  }

  function getImageUrl(file){
    if(typeof file==="string")return file;
    if(file&&typeof file==="object")return file.url||file.path||file.name||"";
    return "";
  }

  function explainError(error){
    const message=String(error?.message||error||"Kesalahan tidak diketahui");
    if(/queue|rank|pending|busy|overloaded|zero.?gpu|timeout/i.test(message))
      return "Space sedang antre atau kapasitas GPU penuh. Tunggu beberapa menit lalu coba lagi. Detail: "+message;
    if(/not found|404|does not exist/i.test(message))
      return "Space tidak ditemukan atau alamat API berubah. Buka Space resmi untuk memeriksa statusnya. Detail: "+message;
    if(/fetch|network|cors/i.test(message))
      return "Koneksi ke Space gagal. Coba lagi atau buka Space resminya untuk memastikan layanan aktif. Detail: "+message;
    return "Generate gagal: "+message;
  }

  async function generateImage(){
    if(busy)return;
    const prompt=getSelectedPrompt();
    if(!prompt){setStatus("Tekan Buat Prompt terlebih dahulu.",true);return;}
    busy=true;
    const button=document.getElementById("hf-generate-image");
    button.disabled=true;button.textContent="Mengantre dan membuat gambar…";
    setStatus("Menghubungkan ke Z-Image-Turbo. Space publik dapat memiliki antrean GPU.");
    const output=document.getElementById("hf-image-output");output.replaceChildren();

    try{
      const {Client}=await import("https://cdn.jsdelivr.net/npm/@gradio/client/dist/index.min.js");
      const client=await Client.connect(SPACE_ID);
      const result=await client.predict(API_NAME,[prompt,1024,1024,9,42,true]);
      const file=result?.data?.[0];
      const url=getImageUrl(file);
      if(!url)throw new Error("Space selesai merespons tetapi tidak mengirim alamat gambar.");
      if(downloadUrl)URL.revokeObjectURL(downloadUrl);

      const image=document.createElement("img");
      image.src=url;image.alt="Gambar hasil generasi Z-Image-Turbo";
      image.referrerPolicy="no-referrer";
      image.addEventListener("error",()=>setStatus("Gambar diterima tetapi gagal dimuat. Buka Space resmi untuk memeriksa hasilnya.",true),{once:true});

      const download=document.createElement("a");
      download.id="hf-download-image";download.href=url;
      download.target="_blank";download.rel="noopener";
      download.download="AI-Image-Studio-Z-Image-Turbo.png";
      download.textContent="Buka / Unduh Gambar";
      output.append(image,download);
      const seed=result?.data?.[1];
      setStatus("Gambar berhasil dibuat melalui Space publik. Seed: "+(seed??"otomatis")+".");
    }catch(error){
      console.error("Hugging Face Space image generation:",error);
      setStatus(explainError(error),true);
      const link=document.createElement("a");
      link.href="https://huggingface.co/spaces/"+SPACE_ID;
      link.target="_blank";link.rel="noopener";
      link.textContent="Buka Z-Image-Turbo di Hugging Face";
      link.style.display="inline-block";link.style.marginTop="10px";link.style.color="#cbb8ff";
      output.append(link);
    }finally{
      busy=false;button.disabled=false;button.textContent="✦ GENERATE GAMBAR AI";
    }
  }

  function mount(){
    const promptResults=document.getElementById("prompt-results");
    if(!promptResults||document.getElementById("hf-image-generator"))return;
    const section=document.createElement("section");section.id="hf-image-generator";
    section.innerHTML=`
      <h3>Generate Gambar AI</h3>
      <p class="hf-gen-help">Menggunakan Z-Image-Turbo melalui Hugging Face Spaces. Tidak menggunakan kredit Inference Providers.</p>
      <label for="hf-image-variation">Pilih variasi prompt</label>
      <select id="hf-image-variation"><option value="">Buat prompt terlebih dahulu</option></select>
      <button id="hf-generate-image" type="button">✦ GENERATE GAMBAR AI</button>
      <p id="hf-image-status" role="status">Buat prompt, pilih variasi, lalu tekan Generate Gambar AI.</p>
      <div id="hf-image-output"></div>
      <p class="hf-cost-note">Model: Tongyi-MAI/Z-Image-Turbo · Space publik: mrfakename/Z-Image-Turbo · GPU ZeroGPU gratis memiliki kuota harian dan antrean. Ketersediaan dapat berubah.</p>
    `;
    promptResults.insertAdjacentElement("afterend",section);
    document.getElementById("hf-generate-image").addEventListener("click",generateImage);
    renderVariationOptions();
    new MutationObserver(renderVariationOptions).observe(promptResults,{childList:true,subtree:true});
  }

  document.addEventListener("DOMContentLoaded",()=>{addStyles();mount();});
})();
