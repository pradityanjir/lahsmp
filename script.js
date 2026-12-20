const form = document.getElementById("registrationForm");
const message = document.getElementById("formMessage");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.className = "form-message";

  if (!form.checkValidity()) {
    message.textContent = "Periksa kembali formulir. Pastikan semua kolom wajib sudah diisi dengan benar.";
    message.classList.add("error");
    form.reportValidity();
    return;
  }

  const button = form.querySelector(".submit-btn");
  const originalText = button.innerHTML;
  button.disabled = true;
  button.textContent = "Mengirim pendaftaran...";

  const formData = new FormData(form);
  const payload = {
    nickname: String(formData.get("nickname") || "").trim(),
    age: Number(formData.get("age")),
    minecraft: String(formData.get("minecraft") || "").trim(),
    platform: String(formData.get("platform") || "").trim(),
    discord: String(formData.get("discord") || "").trim(),
    reason: String(formData.get("reason") || "").trim(),
    agree: form.elements.agree.checked
  };

  try {
    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json();

    if (!response.ok) throw new Error(result.error || "Pendaftaran gagal dikirim.");

    message.textContent = "Pendaftaran berhasil dikirim! Admin LAH SMP akan memeriksanya melalui Discord.";
    message.classList.add("success");
    form.reset();
  } catch (error) {
    message.textContent = error.message || "Tidak dapat menghubungi server. Coba lagi nanti.";
    message.classList.add("error");
  } finally {
    button.disabled = false;
    button.innerHTML = originalText;
  }
});

form.elements.minecraft.addEventListener("input", (event) => {
  event.target.value = event.target.value.replace(/[^A-Za-z0-9_]/g, "");
});
