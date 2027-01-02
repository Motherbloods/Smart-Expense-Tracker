const { sendMessage } = require("../services/telegram.service");
const handleHelpCommand = async (telegramId, res) => {
  const helpMessage = `
📖 *Panduan Smart Expense Bot*

*PERINTAH*
/start - Mulai dan dapatkan kode login
/login - Minta kode login baru
/help - Panduan ini
/pengeluaran - Catat pengeluaran
/pemasukan - Catat pemasukan
/saldo - Sisa tiap sumber pemasukan
/ringkasan - Total hari ini dan bulan ini
/batal - Batalkan catatan yang belum disimpan

*CATAT PENGELUARAN*
Tulis langsung seperti chat biasa atau awali dengan /pengeluaran.
Contoh: \`makan siang 15rb, bensin 30k kemarin\`
Periksa ringkasannya, lalu tekan Simpan.
Nominal bisa ditulis 15000, 15.000, 15rb, atau 1,5jt.
Salah catat? Tekan tombol Hapus di pesan Tersimpan.

*CATAT PEMASUKAN*
Pisahkan dengan koma: nama, jumlah, sumber, catatan (opsional).
Contoh: \`/pemasukan Gaji Januari, 5000000, Kantor, termasuk bonus\`
Di sini tulis angka desimal pakai titik, misalnya 1.5jt.

Laporan lengkap ada di dashboard web.
  `;

  await sendMessage(telegramId, helpMessage, { parse_mode: "Markdown" });
  res.status(200).send({ status: "Help message sent" });
};

module.exports = { handleHelpCommand };
