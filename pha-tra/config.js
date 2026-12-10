/*
 * PHA TRÀ CHUẨN VỊ - CẤU HÌNH
 * ---------------------------------------------------------------
 * Mọi con số của game nằm ở đây. Chủ dự án có thể sửa trực tiếp,
 * không cần đụng vào game.js. Đơn vị ghi ở chú thích từng dòng.
 * Mức chấm: 'perfect' = Hoàn hảo, 'good' = Tốt, 'off' = Lệch.
 */
var CONFIG = {
  /* ---------- LOẠI TRÀ ---------- */
  teas: {
    dinh: {
      name: 'Trà Đinh',
      temp: 85,                 // nhiệt độ nước mục tiêu, °C
      pots: { su: 'perfect', dat: 'good', thuytinh: 'off' }, // ấm đúng / gần đúng / sai
      brewSeconds: 45           // thời gian hãm để màu đi từ 0 đến 100%, giây
    },
    tomnon: {
      name: 'Trà Tôm Non',
      temp: 80,
      pots: { thuytinh: 'perfect', su: 'good', dat: 'off' },
      brewSeconds: 38
    },
    moccau: {
      name: 'Trà Mộc Câu',
      temp: 90,
      pots: { dat: 'perfect', su: 'good', thuytinh: 'off' },
      brewSeconds: 52
    }
  },

  /* ---------- ĐỘ ĐẶC ---------- */
  strengths: {
    nhat: { name: 'Nhạt', grams: 2, colorTarget: 30 }, // grams: lượng trà khô cho ấm 200 ml; colorTarget: màu mục tiêu t (%)
    vua:  { name: 'Vừa',  grams: 3, colorTarget: 55 },
    dac:  { name: 'Đặc',  grams: 5, colorTarget: 80 }
  },

  /* ---------- ẤM ---------- */
  pots: {
    su:       { name: 'Ấm sứ',        keep: 'Giữ nhiệt vừa', heatLossPer10s: 1.0 }, // °C mất đi mỗi 10 giây ở bước 5
    dat:      { name: 'Ấm đất',       keep: 'Giữ nhiệt tốt', heatLossPer10s: 0.6 },
    thuytinh: { name: 'Ấm thủy tinh', keep: 'Giữ nhiệt kém', heatLossPer10s: 1.5 }
  },
  potOrder: ['su', 'dat', 'thuytinh'],   // thứ tự 3 thẻ ấm ở bước 2

  /* ---------- CẤP ĐỘ ---------- */
  levels: [
    {
      name: 'Tập sự',
      notebookUses: null,       // số lần mở sổ tay mỗi ván; null = không giới hạn
      hints: true,              // hiện thanh gợi ý (bước 1, 3, 5), dấu "Hợp với trà này" (bước 2), vòng hương (bước 4), số % (bước 6)
      rinseLapSec: 3.0,         // bước 2: thời gian chấm sáng chạy 1 vòng, giây
      washRingRadius: 90,       // bước 4: bán kính vòng dẫn, px
      scaleJitter: 0,           // bước 3: số trên cân dao động ±g (giá trị thật không đổi)
      scaleBlankRatio: null,    // bước 3: cân tắt số khi đổ quá tỉ lệ này của mục tiêu; null = không tắt
      thermoDelaySec: 0,        // bước 1: nhiệt kế hiển thị trễ, giây
      customerAsks: false,      // bước 5: khách hỏi
      distractions: false,      // hơi nước che, ấm rung nhẹ (bước 1, 4, 5, 6)
      fadeCupMarks: false       // bước 6: vạch ở chén 1 và chén 3 mờ dần
    },
    {
      name: 'Quen tay',
      notebookUses: 2,
      hints: false,
      rinseLapSec: 2.4,
      washRingRadius: 90,
      scaleJitter: 0.2,
      scaleBlankRatio: null,
      thermoDelaySec: 0,
      customerAsks: true,
      distractions: false,
      fadeCupMarks: false
    },
    {
      name: 'Chuyên tâm',
      notebookUses: 1,
      hints: false,
      rinseLapSec: 2.0,
      washRingRadius: 75,
      scaleJitter: 0,
      scaleBlankRatio: 0.6,
      thermoDelaySec: 1,
      customerAsks: true,
      distractions: true,
      fadeCupMarks: true
    }
  ],

  /* ---------- BƯỚC 1: PHA NHIỆT ĐỘ ---------- */
  step1: {
    boilTemp: 100,              // nhiệt nước sôi, °C
    coldTemp: 25,               // nhiệt nước lọc, °C
    flowMlPerSec: 30,           // mỗi vòi rót bao nhiêu ml mỗi giây
    lockIdleSec: 1.2,           // chốt kết quả khi không giữ nút nào trong chừng này giây
    maxMl: 210,                 // tự dừng khi tổng đạt mức này
    volMin: 190,                // thể tích hợp lệ, ml
    volMax: 210,
    perfectTempDiff: 1,         // lệch nhiệt tối đa để Hoàn hảo, °C
    goodTempDiff: 3             // lệch nhiệt tối đa để Tốt, °C
  },

  /* ---------- BƯỚC 2: CHỌN ẤM VÀ TRÁNG ẤM ---------- */
  step2: {
    ringRadius: 130,            // bán kính vòng dẫn, px
    laps: 3,                    // số vòng chấm sáng chạy
    perfectDev: 0.15,           // độ lệch trung bình / bán kính, tối đa để Hoàn hảo
    goodDev: 0.30               // tối đa để Tốt
  },

  /* ---------- BƯỚC 3: CÂN TRÀ ---------- */
  step3: {
    startRate: 1,               // tốc độ đổ ban đầu, g/giây
    accel: 0.5,                 // tốc độ tăng thêm mỗi giây giữ liên tục, g/giây
    perfectDiff: 0.3,           // lệch tối đa để Hoàn hảo, g
    goodDiff: 0.8,              // lệch tối đa để Tốt, g
    scaleMaxG: 6                // độ dài thanh gợi ý, g
  },

  /* ---------- BƯỚC 4: RỬA TRÀ ---------- */
  step4: {
    laps: 2,                    // số vòng phải rót
    offTrackPx: 20,             // lỗi A: cách vòng dẫn quá chừng này px ...
    offTrackMaxRatio: 0.25,     // ... trong hơn tỉ lệ thời gian này
    speedVarMax: 0.30,          // lỗi A: tốc độ góc đổi quá 30% so với trung bình
    speedWindowSec: 0.4,        // cửa sổ làm mượt khi đo tốc độ góc, giây
    centerRadius: 35,           // lỗi B: vùng giữa, px
    centerMaxSec: 0.5,          // lỗi B: ở vùng giữa quá chừng này giây
    waitMin: 5,                 // lỗi C: phải bắt đầu kéo cần trong khoảng [waitMin, waitMax] giây sau khi rót xong
    waitMax: 8,
    leverPx: 260,               // chiều dài cần nghiêng, px
    tiltMinSec: 1.5,            // lỗi D: kéo hết cần nhanh hơn chừng này thì rơi lá
    secPerLeaf: 0.25,           // mỗi 0,25 giây thiếu rơi 1 lá (làm tròn lên)
    leavesForError: 2           // rơi từ chừng này lá trở lên thì tính lỗi D
  },

  /* ---------- BƯỚC 5: HÃM TRÀ ---------- */
  step5: {
    // 5 nấc màu nước theo tiến độ p (%)
    colorStops: [
      [0, '#EAF4EC'],
      [25, '#F2E8A8'],
      [50, '#D9D56B'],
      [75, '#C9A227'],
      [100, '#8A5A2B']
    ],
    perfectDiff: 5,             // |p - t| tối đa để Hoàn hảo, điểm %
    goodDiff: 12,               // |p - t| tối đa để Tốt
    lidBoost: 2,                // mỗi lần Ủ nắp cộng, °C
    lidCooldownSec: 3,          // hồi chiêu Ủ nắp, giây
    stuffyPresses: 4,           // ủ từ chừng này lần ...
    stuffyWindowSec: 10,        // ... trong chừng này giây thì bị ngộp
    stuffySpeed: 1.5,           // khi ngộp, p chạy nhanh gấp
    stuffySec: 5,               // thời gian ngộp, giây
    minPourTemp: 75,            // rót khi nhiệt dưới mức này thì hạ kết quả một mức
    autoPourFactor: 1.5,        // quá 1,5 lần thời gian hãm thì tự rót và tính Lệch
    askEveryMin: 12,            // khách hỏi mỗi 12 đến 15 giây (từ cấp 2)
    askEveryMax: 15,
    askAnswerSec: 3,            // phải chạm Trả lời trong chừng này giây
    askMissSteamSec: 4,         // bỏ lỡ thì hơi nước che chén thử chừng này giây
    steamEverySec: 10,          // cấp 3: hơi nước ngẫu nhiên che chén thử mỗi 10 giây ...
    steamSec: 2,                // ... trong 2 giây
    hintZone: 5                 // cấp 1: nửa bề rộng vùng xanh trên thanh gợi ý, điểm %
  },

  /* ---------- BƯỚC 6: RÓT ĐỀU RA CHÉN ---------- */
  step6: {
    unitsInPot: 3,              // lượng nước trong ấm, đơn vị (1 đơn vị = 1 chén chuẩn)
    unitPct: 70,                // 1 đơn vị nước = 70% chiều cao lòng chén
    unitsPerSec: 0.25,          // tốc độ rót, đơn vị/giây
    overflowPct: 90,            // vượt mức này là tràn, tính Lệch
    perfectMin: 65, perfectMax: 75, perfectSpread: 5,  // Hoàn hảo: mọi chén trong [65, 75]% và cao nhất - thấp nhất ≤ 5%
    goodMin: 60, goodMax: 80, goodSpread: 10,           // Tốt: mọi chén trong [60, 80]% và chênh ≤ 10%
    markFadeSec: 8              // cấp 3: vạch 70% ở chén 1 và 3 mờ hẳn sau chừng này giây
  },

  /* ---------- ĐIỂM, DANH HIỆU, QUÀ ---------- */
  points: { perfect: 10, good: 6, off: 2 },
  rewards: {
    smallGiftMinPerfect: 3,     // Quà nhỏ: ít nhất 3 bước Hoàn hảo (cũng là điều kiện mở cấp sau)
    chuanViMinPerfect: 4,       // "Trà chuẩn vị": không bước Lệch và ít nhất 4 bước Hoàn hảo
    bigVoucherLevel: 3,         // ở cấp này, danh hiệu "Trà chuẩn vị" cho Voucher lớn
    maxGiftsPerDay: 1,          // tối đa quà mỗi thiết bị mỗi ngày
    validDays: 30,              // hạn dùng mã quà, tính từ lúc nhận
    codePrefix: 'TDVN',         // mã dạng TDVN-XXXX-XXXX
    names: {                    // tên quà (chữ giữ chỗ, sửa theo chương trình thật)
      smallGift: 'Quà nhỏ',
      voucher: 'Voucher mua trà',
      bigVoucher: 'Voucher lớn'
    },
    redeemNote: 'Đưa mã này cho nhân viên tại 61 Quốc Tử Giám hoặc 92 Hàng Đường'
  },

  storageKey: 'phaTraChuanVi.v1' // khóa lưu localStorage
};

if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
