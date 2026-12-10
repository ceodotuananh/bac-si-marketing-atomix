// Chạy: node --test pha-tra/tests/*.test.js
// Kiểm tra 6 hàm chấm điểm ở biên dung sai (đúng biên và vừa vượt biên).
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../config.js');
const S = require('../game.js');

const JUST = 0.01; // "vừa vượt" dung sai

test('Bước 1: Pha nhiệt độ', () => {
  const T = 85;
  // nhiệt: biên 1°C (Hoàn hảo), 3°C (Tốt)
  assert.equal(S.gradeStep1(200, 85, T), 'perfect');
  assert.equal(S.gradeStep1(200, 86, T), 'perfect');
  assert.equal(S.gradeStep1(200, 84, T), 'perfect');
  assert.equal(S.gradeStep1(200, 86 + JUST, T), 'good');
  assert.equal(S.gradeStep1(200, 88, T), 'good');
  assert.equal(S.gradeStep1(200, 82, T), 'good');
  assert.equal(S.gradeStep1(200, 88 + JUST, T), 'off');
  assert.equal(S.gradeStep1(200, 82 - JUST, T), 'off');
  // thể tích: 190 đến 210 ml
  assert.equal(S.gradeStep1(190, 85, T), 'perfect');
  assert.equal(S.gradeStep1(210, 85, T), 'perfect');
  assert.equal(S.gradeStep1(190 - JUST, 85, T), 'off');
  assert.equal(S.gradeStep1(210 + JUST, 85, T), 'off');
  assert.equal(S.gradeStep1(150, 85, T), 'off');
  // công thức pha
  assert.equal(S.mixTemp(100, 100), 62.5);
  assert.equal(S.mixTemp(0, 0), null);
  const vb = 200 * (85 - 25) / 75; // 160 ml sôi + 40 ml lọc = 85°C
  assert.ok(Math.abs(S.mixTemp(vb, 200 - vb) - 85) < 1e-9);
});

test('Bước 2: Chọn ấm và tráng ấm', () => {
  // ấm: đúng / gần đúng / sai
  assert.equal(S.gradePot('dinh', 'su'), 'perfect');
  assert.equal(S.gradePot('dinh', 'dat'), 'good');
  assert.equal(S.gradePot('dinh', 'thuytinh'), 'off');
  assert.equal(S.gradePot('tomnon', 'thuytinh'), 'perfect');
  assert.equal(S.gradePot('tomnon', 'su'), 'good');
  assert.equal(S.gradePot('tomnon', 'dat'), 'off');
  assert.equal(S.gradePot('moccau', 'dat'), 'perfect');
  assert.equal(S.gradePot('moccau', 'su'), 'good');
  assert.equal(S.gradePot('moccau', 'thuytinh'), 'off');
  // tráng: 15% / 30%
  assert.equal(S.gradeRinse(0.15), 'perfect');
  assert.equal(S.gradeRinse(0.15 + JUST), 'good');
  assert.equal(S.gradeRinse(0.30), 'good');
  assert.equal(S.gradeRinse(0.30 + JUST), 'off');
  // mức bước = mức thấp hơn
  assert.equal(S.gradeStep2('dinh', 'su', 0.10), 'perfect');
  assert.equal(S.gradeStep2('dinh', 'su', 0.20), 'good');
  assert.equal(S.gradeStep2('dinh', 'dat', 0.05), 'good');
  assert.equal(S.gradeStep2('dinh', 'thuytinh', 0.0), 'off');
  assert.equal(S.gradeStep2('dinh', 'su', 0.31), 'off');
});

test('Bước 3: Cân trà', () => {
  for (const target of [2, 3, 5]) {
    assert.equal(S.gradeStep3(target, target), 'perfect');
    assert.equal(S.gradeStep3(target + 0.3, target), 'perfect');
    assert.equal(S.gradeStep3(target - 0.3, target), 'perfect');
    assert.equal(S.gradeStep3(target + 0.3 + JUST, target), 'good');
    assert.equal(S.gradeStep3(target - 0.3 - JUST, target), 'good');
    assert.equal(S.gradeStep3(target + 0.8, target), 'good');
    assert.equal(S.gradeStep3(target - 0.8, target), 'good');
    assert.equal(S.gradeStep3(target + 0.8 + JUST, target), 'off');
    assert.equal(S.gradeStep3(target - 0.8 - JUST, target), 'off');
  }
  // tốc độ đổ: 1 g/s, tăng 0,5 g/s mỗi giây -> sau 2 s được 2 + 1 = 3 g
  assert.equal(S.gramsAfter(0), 0);
  assert.equal(S.gramsAfter(1), 1.25);
  assert.equal(S.gramsAfter(2), 3);
});

test('Bước 4: Rửa trà', () => {
  const ok = { offRatio: 0.1, speedVar: 0.1, centerSec: 0, startDelay: 6, tiltSec: 2 };
  assert.deepEqual(S.step4Errors(ok), []);
  assert.equal(S.gradeStep4(0), 'perfect');
  assert.equal(S.gradeStep4(1), 'good');
  assert.equal(S.gradeStep4(2), 'off');
  assert.equal(S.gradeStep4(4), 'off');
  // Lỗi A: lệch vòng > 25% thời gian, hoặc tốc độ góc đổi > 30%
  assert.deepEqual(S.step4Errors({ ...ok, offRatio: 0.25 }), []);
  assert.deepEqual(S.step4Errors({ ...ok, offRatio: 0.25 + JUST }), ['A']);
  assert.deepEqual(S.step4Errors({ ...ok, speedVar: 0.30 }), []);
  assert.deepEqual(S.step4Errors({ ...ok, speedVar: 0.30 + JUST }), ['A']);
  // Lỗi B: ở vùng giữa > 0,5 s
  assert.deepEqual(S.step4Errors({ ...ok, centerSec: 0.5 }), []);
  assert.deepEqual(S.step4Errors({ ...ok, centerSec: 0.5 + JUST }), ['B']);
  // Lỗi C: bắt đầu kéo ngoài [5, 8] s
  assert.deepEqual(S.step4Errors({ ...ok, startDelay: 5 }), []);
  assert.deepEqual(S.step4Errors({ ...ok, startDelay: 8 }), []);
  assert.deepEqual(S.step4Errors({ ...ok, startDelay: 5 - JUST }), ['C']);
  assert.deepEqual(S.step4Errors({ ...ok, startDelay: 8 + JUST }), ['C']);
  // Lỗi D: kéo dưới 1,5 s, mỗi 0,25 s thiếu rơi 1 lá (làm tròn lên), từ 2 lá là lỗi
  assert.equal(S.leavesDropped(1.5), 0);
  assert.equal(S.leavesDropped(1.5 - JUST), 1);
  assert.equal(S.leavesDropped(1.25), 1);
  assert.equal(S.leavesDropped(1.25 - JUST), 2);
  assert.equal(S.leavesDropped(0.5), 4);
  assert.deepEqual(S.step4Errors({ ...ok, tiltSec: 1.25 }), []);
  assert.deepEqual(S.step4Errors({ ...ok, tiltSec: 1.25 - JUST }), ['D']);
  // nhiều lỗi
  assert.deepEqual(S.step4Errors({ offRatio: 0.5, speedVar: 0, centerSec: 1, startDelay: 2, tiltSec: 0.2 }), ['A', 'B', 'C', 'D']);
});

test('Bước 5: Hãm trà', () => {
  const t = 55;
  assert.equal(S.gradeStep5(55, t, 85), 'perfect');
  assert.equal(S.gradeStep5(60, t, 85), 'perfect');
  assert.equal(S.gradeStep5(50, t, 85), 'perfect');
  assert.equal(S.gradeStep5(60 + JUST, t, 85), 'good');
  assert.equal(S.gradeStep5(67, t, 85), 'good');
  assert.equal(S.gradeStep5(43, t, 85), 'good');
  assert.equal(S.gradeStep5(67 + JUST, t, 85), 'off');
  assert.equal(S.gradeStep5(43 - JUST, t, 85), 'off');
  // dưới 75°C: hạ một mức
  assert.equal(S.gradeStep5(55, t, 75), 'perfect');
  assert.equal(S.gradeStep5(55, t, 75 - JUST), 'good');
  assert.equal(S.gradeStep5(65, t, 74), 'off');
  assert.equal(S.gradeStep5(80, t, 74), 'off');
  // tự rót sau 1,5 lần thời gian hãm
  assert.equal(S.gradeStep5(55, t, 85, true), 'off');
  // màu: 5 nấc và nội suy tuyến tính
  assert.equal(S.colorAt(0), '#EAF4EC');
  assert.equal(S.colorAt(25), '#F2E8A8');
  assert.equal(S.colorAt(50), '#D9D56B');
  assert.equal(S.colorAt(75), '#C9A227');
  assert.equal(S.colorAt(100), '#8A5A2B');
  assert.equal(S.colorAt(12.5), '#EEEECA');
});

test('Bước 6: Rót đều ra chén', () => {
  assert.equal(S.gradeStep6([70, 70, 70]), 'perfect');
  assert.equal(S.gradeStep6([65, 70, 70]), 'perfect');
  assert.equal(S.gradeStep6([70, 75, 70]), 'perfect');
  assert.equal(S.gradeStep6([65 - JUST, 70, 70]), 'good');   // ra ngoài 65-75
  assert.equal(S.gradeStep6([75 + JUST, 70, 70]), 'good');
  assert.equal(S.gradeStep6([66, 71, 71 + JUST]), 'good');   // chênh vừa quá 5
  assert.equal(S.gradeStep6([66, 71, 71]), 'perfect');       // chênh đúng 5
  assert.equal(S.gradeStep6([60, 70, 70]), 'good');
  assert.equal(S.gradeStep6([80, 70, 70]), 'good');
  assert.equal(S.gradeStep6([60 - JUST, 70, 70]), 'off');
  assert.equal(S.gradeStep6([80 + JUST, 70, 70]), 'off');
  assert.equal(S.gradeStep6([62, 72, 72]), 'good');          // chênh đúng 10
  assert.equal(S.gradeStep6([62, 72 + JUST, 70]), 'off');    // chênh vừa quá 10
  // tràn: vượt 90%
  assert.equal(S.gradeStep6([90, 60, 60]), 'off');           // 90 không tràn nhưng ngoài khoảng Tốt
  assert.equal(S.gradeStep6([90 + JUST, 60, 60]), 'off');
});

test('Tổng kết, danh hiệu và quà', () => {
  const P = 'perfect', G = 'good', O = 'off';
  let s = S.summarize([P, P, P, P, P, P], 0);
  assert.equal(s.score, 60); assert.equal(s.chuanVi, true); assert.equal(s.gift, 'voucher');
  s = S.summarize([P, P, P, P, G, G], 2);
  assert.equal(s.score, 52); assert.equal(s.chuanVi, true); assert.equal(s.gift, 'bigVoucher');
  s = S.summarize([P, P, P, G, G, G], 1);
  assert.equal(s.chuanVi, false); assert.equal(s.gift, 'smallGift'); assert.equal(s.unlocksNext, true);
  s = S.summarize([P, P, P, P, P, O], 0);
  assert.equal(s.chuanVi, false); assert.equal(s.gift, 'smallGift');
  s = S.summarize([P, P, G, G, G, O], 0);
  assert.equal(s.gift, null); assert.equal(s.unlocksNext, false); assert.equal(s.needPerfect, 1);
  assert.equal(S.lowerGrade('perfect'), 'good');
  assert.equal(S.lowerGrade('good'), 'off');
  assert.equal(S.lowerGrade('off'), 'off');
  assert.equal(C.points.perfect + C.points.good + C.points.off, 18);
});
