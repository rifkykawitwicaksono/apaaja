/* AI Image Studio — Hugging Face Inference Providers image generation.
   Requires OAuth scope: inference-api. Token remains in sessionStorage.
*/
(() => {
  "use strict";

  const MODEL = "black-forest-labs/FLUX.1-schnell";
  const PROVIDER = "fal-ai";
  let busy = false;
  let imageUrl = "";

  const styles = `
    #hf-image-generator{margin:22px 0;padding:20px;border:1px solid rgba(167,139,250,.38);border-radius:14px;background:linear-gradient(145deg,#211a32,#171322);color:#f5f1ff}
    #hf-image-generator h3{margin:0 0 8px;font-size:17px}
    #hf-image-generator .hf-gen-help{font-size:12px;color:#b8aecb;margin:0 0 16px}
    #hf-image-generator label{display:block;font-size:12px;font-weight:700;margin:10px 0 6px}
    #hf-image-generator select{width:100%;max-width:420px;padding:11px;border-radius:9px;background:#100d1c;color:#f5f1ff;border:1px solid #493b62}
    #hf-image-generator .hf-gen-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    #hf-generate-image{margin-top:14px;border:0;border-radius:10px;padding:13px 20px;background:linear-gradient(100deg,#9b76ec,#7554cf);color:white;font-weight:800;cursor:pointer}
    #hf-generate-image:disabled{opacity:.55;cursor:wait}
    #hf-image-status{font-size:13px;color:#cfc5e2;margin-top:12px;white-space:pre-wrap}
    #hf-image-status.error{color:#ff9b9b}
    #hf-image-output{margin-top:16px}
    #hf-image-output img{display:block;max-width:100%;height:auto;max-height:760px;object-fit:contain;border-radius:12px;border:1px solid #493b62}
    #hf-download-image{display:inline-block;margin-top:10px;padding:10px 14px;border-radius:9px;background:#302647;color:#fff;text-decoration:none;font-weight:700}
    #hf-image-generator .hf-cost-note{font-size:11px;color:#a99fba;margin-top:12px}
  `;

  function addStyles() {
    if (document.getElementById("hf-image-generator-style")) return;
    const style = document.createElement("style");
    style.id = "hf-image-generator-style";
    style.textContent = styles;
    document.head.appendChild(style);
  }

  function getPromptCards() {
    return [...document.querySelectorAll("#prompt-results .prompt-card")];
  }

  function renderVariationOptions() {
    const select = document.getElementById("hf-image-variation");
    if (!select) return;
    const cards = getPromptCards();
    const previous = select.value;
    select.innerHTML = cards.map((card, i) =>
      '<option value="' + i + '">Variasi ' + (i + 1) + '</option>'
    ).join("");
    if (cards.length && Number(previous) < cards.length) select.value = previous;
    if (!cards.length) select.innerHTML = '<option value="">Buat prompt terlebih dahulu</option>';
  }

  function setStatus(message, isError = false) {
    const status = document.getElementById("hf-image-status");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  function getSelectedPrompt() {
    const cards = getPromptCards();
    const index = Number(document.getElementById("hf-image-variation")?.value || 0);
    const card = cards[index];
    if (!card) return null;
    const fields = card.querySelectorAll("textarea");
    return {
      main: fields[0]?.value.trim() || "",
      negative: fields[1]?.value.trim() || ""
    };
  }

  function explainError(error) {
    const message = String(error?.message || error || "Kesalahan tidak diketahui");
    if (/401|403|unauthorized|forbidden|scope|permission/i.test(message)) {
      return "Izin Hugging Face belum cukup. Keluar dari akun, login kembali, lalu setujui izin inference-api. Pastikan model FLUX juga sudah disetujui aksesnya di Hugging Face. Detail: " + message;
    }
    if (/402|payment|credit|billing|quota/i.test(message)) {
      return "Kredit atau pengaturan pembayaran Inference Providers tidak mencukupi. Periksa pengaturan Inference Providers Hugging Face. Detail: " + message;
    }
    if (/429|rate.?limit|queue|busy/i.test(message)) {
      return "Layanan sedang sibuk atau batas permintaan tercapai. Tunggu sebentar lalu coba lagi. Detail: " + message;
    }
    if (/fetch|network|cors/i.test(message)) {
      return "Koneksi ke layanan Hugging Face gagal. Periksa internet lalu coba lagi. Detail: " + message;
    }
    return "Gagal membuat gambar: " + message;
  }

  async function generateImage() {
    if (busy) return;
    const prompt = getSelectedPrompt();
    if (!prompt?.main) {
      setStatus("Tekan Buat Prompt terlebih dahulu.", true);
      return;
    }
    const token = window.HFStudioAuth?.getAccessToken?.();
    if (!token) {
      setStatus("Login Hugging Face belum aktif. Login terlebih dahulu, kemudian buat ulang prompt.", true);
      return;
    }

    busy = true;
    const button = document.getElementById("hf-generate-image");
    button.disabled = true;
    button.textContent = "Sedang membuat gambar…";
    setStatus("Menghubungkan ke Hugging Face dan mengirim prompt. Proses dapat memerlukan waktu.");
    const output = document.getElementById("hf-image-output");
    output.replaceChildren();

    try {
      const { InferenceClient } = await import("https://esm.sh/@huggingface/inference");
      const client = new InferenceClient(token);
      const blob = await client.textToImage({
        model: MODEL,
        provider: PROVIDER,
        inputs: prompt.main,
        parameters: {
          num_inference_steps: 4,
          ...(prompt.negative ? { negative_prompt: prompt.negative } : {})
        }
      });
      if (!(blob instanceof Blob) || !blob.type.startsWith("image/")) {
        throw new Error("Respons layanan bukan berkas gambar yang dapat ditampilkan.");
      }
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = URL.createObjectURL(blob);

      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = "Gambar hasil generasi AI";
      const download = document.createElement("a");
      download.id = "hf-download-image";
      download.href = imageUrl;
      download.download = "AI-Image-Studio-FLUX.png";
      download.textContent = "Unduh Gambar";
      output.append(image, download);
      setStatus("Gambar berhasil dibuat. Kamu bisa melihat dan mengunduh hasilnya di bawah ini.");
    } catch (error) {
      console.error("HF image generation:", error);
      setStatus(explainError(error), true);
    } finally {
      busy = false;
      button.disabled = false;
      button.textContent = "✦ GENERATE GAMBAR AI";
    }
  }

  function mount() {
    const promptResults = document.getElementById("prompt-results");
    if (!promptResults || document.getElementById("hf-image-generator")) return;
    const section = document.createElement("section");
    section.id = "hf-image-generator";
    section.innerHTML = `
      <h3>Generate Gambar AI</h3>
      <p class="hf-gen-help">Kirim prompt pilihanmu ke Hugging Face untuk menghasilkan gambar sungguhan.</p>
      <label for="hf-image-variation">Pilih variasi prompt</label>
      <select id="hf-image-variation"><option value="">Buat prompt terlebih dahulu</option></select>
      <div class="hf-gen-row">
        <button id="hf-generate-image" type="button">✦ GENERATE GAMBAR AI</button>
      </div>
      <p id="hf-image-status" role="status">Siapkan prompt, lalu tekan tombol Generate Gambar AI.</p>
      <div id="hf-image-output"></div>
      <p class="hf-cost-note">Model: FLUX.1 schnell · Provider: Fal AI melalui Hugging Face. Pemakaian provider dapat mengurangi kredit atau menimbulkan biaya sesuai pengaturan akun Hugging Face.</p>
    `;
    promptResults.insertAdjacentElement("afterend", section);
    document.getElementById("hf-generate-image").addEventListener("click", generateImage);
    renderVariationOptions();
    const observer = new MutationObserver(renderVariationOptions);
    observer.observe(promptResults, { childList: true, subtree: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    addStyles();
    mount();
  });
})();
