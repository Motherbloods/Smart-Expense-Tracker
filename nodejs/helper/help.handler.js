const { sendMessage } = require("../services/telegram.service");
const handleHelpCommand = async (telegramId, res) => {
  const helpMessage = `
📖 *Panduan Penggunaan Expense Tracker Bot*

*PERINTAH UTAMA:*
- /start - Memulai bot dan registrasi akun
- /help - Menampilkan panduan ini
- /pemasukan - Mencatat pemasukan

*CARA MENCATAT PENGELUARAN:*

Tulis seperti chat biasa, nama dan nominalnya saja.
Contoh: \`makan siang 15rb, bensin 30k kemarin\`
Bot menampilkan ringkasan, lalu tekan Simpan.

*CARA MENCATAT PEMASUKAN:*
Format: \`/pemasukan [nama pemasukan] [jumlah] [sumber] [catatan]\`
Contoh: \`/pemasukan gajian, 5000000, Gaji Bonus bulan ini\`

*TIPS:*
✓ Nominal bisa ditulis 15000, 15.000, 15rb, atau 1,5jt
✓ Kategori diambil dari riwayat Anda, atau dipilih lewat tombol
✓ Akses dashboard web untuk laporan lengkap

Butuh bantuan lebih lanjut? Hubungi admin.
  `;

  await sendMessage(telegramId, helpMessage);
  res.status(200).send({ status: "Help message sent" });
};

module.exports = { handleHelpCommand };
