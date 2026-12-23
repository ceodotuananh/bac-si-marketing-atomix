import { addDays, diffDays } from '@/lib/dates'

export interface Week { title: string; focus: string; milestone: string; actions: string[] }
export interface Month {
  month: number; quarter: 1 | 2 | 3 | 4; title: string; subtitle: string; question: string
  goals: string[]; theory: string; articles: string[]; caseStudy: { title: string; body: string }
  exercises: string[]; experiment: { title: string; hypothesis: string; method: string; metric: string; kill: string }
  outputs: string[]; kpis: { name: string; target: string }[]; weeks: [Week, Week, Week, Week]; review: string[]
}
export const QUARTERS = {
  1: { name: 'REPROGRAM', vi: 'Lập trình lại cách suy nghĩ', desc: 'Nhìn thấy lối mòn, suy luận từ gốc và ra quyết định có quy trình.' },
  2: { name: 'BUILD LEVERAGE', vi: 'Xây đòn bẩy', desc: 'Dùng công nghệ, hệ thống và thử nghiệm để tách kết quả khỏi số giờ làm.' },
  3: { name: 'COMPOUND', vi: 'Tích luỹ', desc: 'Biến tri thức, thương hiệu và phương pháp thành tài sản dùng lại được.' },
  4: { name: 'SCALE & EVOLVE', vi: 'Mở rộng và tiến hoá', desc: 'Nhân rộng điều đã chứng minh, trao quyền và thiết kế năm tiếp theo.' },
} as const
const w = (title: string, focus: string, milestone: string, actions: string[]): Week => ({ title, focus, milestone, actions })

export const PROGRAM: Month[] = [
  {
    month: 1, quarter: 1, title: 'Meta-cognition', subtitle: 'Quan sát chính cách mình đang suy nghĩ', question: 'Làm sao tôi biết mình đúng?',
    goals: ['Nhận ra 3 thiên kiến xuất hiện nhiều nhất ở bản thân, có bằng chứng.', 'Hình thành nhịp 60 phút mỗi ngày phù hợp với lịch thật.', 'Có điểm xuất phát (baseline) để so sánh sau 12 tháng.'],
    theory: 'Trước khi nâng cấp phương pháp, cần thấy hệ điều hành đang chạy. Phần lớn phán đoán diễn ra tự động và chỉ để lại cho ta cảm giác chắc chắn. Tháng này xây một thói quen duy nhất: dừng lại giữa cảm giác và kết luận, viết ra, rồi kiểm tra. Biết tên thiên kiến chưa đủ; nghiên cứu cho thấy ta dễ thấy lỗi ở người khác hơn ở mình (bias blind spot). Vì vậy ta dựa vào nhật ký và người phản biện, không dựa vào ý chí.',
    articles: ['meta-cognition', 'confirmation-bias', 'action-bias', 'present-bias', 'linear-thinking-bias', 'planning-fallacy', 'judgment', 'authority-bias'],
    caseStudy: { title: 'Ray Dalio và cú ngã năm 1982', body: 'Dalio công khai dự báo khủng hoảng và sai; Bridgewater gần như phải làm lại từ đầu. Thay vì tìm cách dự báo giỏi hơn một mình, ông đổi câu hỏi thành "làm sao tôi biết mình đúng?" và chủ động tìm người giỏi không đồng ý với mình. Câu hỏi thảo luận: cơ chế nào trong tuần của bạn đang làm nhiệm vụ phản biện bạn?' },
    exercises: ['Nhật ký thiên kiến: mỗi tối ghi một quyết định, cảm xúc lúc đó và thiên kiến nghi ngờ.', 'Kiểm tra dự báo thời gian: ước lượng rồi đo 10 việc, tính hệ số trễ cá nhân.', 'Phỏng vấn gương: hỏi 3 người thân cận "tôi thường sai theo hướng nào?" và chỉ ghi chép.'],
    experiment: { title: 'Quy tắc 24 giờ', hypothesis: 'Nếu trì hoãn 24 giờ với các phản ứng không khẩn cấp, ít nhất 40% can thiệp sẽ không còn cần thiết.', method: 'Trong 10 ngày, ghi mọi lần muốn can thiệp vào việc đang chạy, chờ 24 giờ rồi quyết lại.', metric: 'Tỷ lệ can thiệp bị huỷ sau 24 giờ', kill: 'Dừng nếu có một sự cố ảnh hưởng khách hàng do chờ.' },
    outputs: ['Bản đồ thiên kiến cá nhân (Knowledge Asset)', 'Hệ số trễ kế hoạch của bạn', 'Lịch 60 phút cố định đã kiểm chứng'],
    kpis: [{ name: 'Số ngày thực hành', target: '≥ 18 ngày' }, { name: 'Ghi chép thiên kiến', target: '≥ 15 lần' }, { name: 'Cuộc phỏng vấn gương', target: '3' }],
    weeks: [
      w('Baseline và nhịp ngày', 'Chọn khung giờ, tự chấm 7 chỉ số tháng, ghi nhật ký đầu tiên.', 'Hoàn thành tự đánh giá đầu kỳ và 4 phiên Daily Upgrade', ['Chọn khung 60 phút ít bị gián đoạn nhất.', 'Điền Monthly Review lần đầu làm baseline.', 'Đọc bài Meta-cognition.']),
      w('Bắt gặp lối tắt', 'Quan sát Confirmation, Action và Present Bias trong việc thật.', 'Ghi được 5 thiên kiến có bối cảnh cụ thể', ['Bắt đầu thử nghiệm Quy tắc 24 giờ.', 'Viết bằng chứng sẽ khiến bạn đổi ý về một niềm tin.']),
      w('Đo sai lệch', 'Đo dự báo thời gian và mức chắc chắn.', 'Có hệ số trễ từ 10 việc đo thật', ['Ước lượng trước, đo sau.', 'Làm 3 cuộc phỏng vấn gương.']),
      w('Tổng hợp', 'Gom mẫu hình thành bản đồ thiên kiến và 3 quy tắc phòng vệ.', 'Lưu Bản đồ thiên kiến thành tài sản và xong Monthly Review', ['Đọc lại toàn bộ nhật ký tháng.', 'Viết 3 quy tắc dạng Khi – Tôi sẽ – Vì.']),
    ],
    review: ['Thiên kiến nào xuất hiện nhiều nhất và trong bối cảnh nào?', 'Quy tắc phòng vệ nào thật sự được dùng?', 'Nhịp 60 phút cần chỉnh gì để bền?'],
  },
  {
    month: 2, quarter: 1, title: 'First Principles', subtitle: 'Suy luận từ nguyên lý gốc', question: 'Tôi biết chắc điều gì, và biết bằng cách nào?',
    goals: ['Phân biệt sự thật, giả định và thói quen trong 3 vấn đề lớn.', 'Thiết kế lại một quy trình từ số không.', 'Tạo thói quen hỏi nguyên nhân gốc trước khi bàn giải pháp.'],
    theory: 'Suy luận bằng tương tự giúp ta đi nhanh trong thế giới ổn định nhưng khoá ta vào cách ngành vẫn làm. Suy luận từ nguyên lý gốc tốn năng lượng, nên chỉ dùng cho vài vấn đề đáng giá. Chìa khoá là phân loại: đây là quy luật, dữ kiện đo được, hay chỉ là "xưa nay vẫn vậy"? Sau đó áp dụng thứ tự xoá → đơn giản hoá → tăng tốc → tự động hoá. Nhớ nguyên tắc hàng rào Chesterton: hiểu vì sao một quy tắc tồn tại trước khi bỏ nó.',
    articles: ['first-principles-thinking', 'musk-first-principles', 'engineering-thinking', 'complexity-bias', 'customer-obsession', 'jobs-to-be-done', 'multidisciplinary-thinking', 'contrarian-thinking'],
    caseStudy: { title: 'IKEA và chiếc bàn tháo chân', body: 'Giữa thập niên 1950, một nhân viên IKEA tháo chân bàn để chất vừa xe và tránh hư hại khi vận chuyển. Từ đó công ty phát triển mạnh ý tưởng đóng gói phẳng: khách tự lắp để đổi lấy giá thấp. Giả định "đồ gỗ phải giao nguyên chiếc" hoá ra là thói quen, không phải quy luật. Câu hỏi thảo luận: dịch vụ của bạn đang "giao nguyên chiếc" thứ gì mà khách có thể tự làm một phần?' },
    exercises: ['Phân loại 20 phát biểu trong một kế hoạch hiện có: sự thật / giả định / thói quen.', 'Tính chi phí hoặc thời gian tối thiểu lý thuyết của một sản phẩm và giải thích phần chênh lệch.', 'Viết lại đề nghị giá trị từ câu JTBD thay vì từ tính năng.'],
    experiment: { title: 'Xoá 30% quy trình', hypothesis: 'Bỏ 30% số bước trong một quy trình sẽ giảm thời gian mà không tăng lỗi.', method: 'Chọn quy trình trên 8 bước, bỏ thử 30% trong 14 ngày, ghi điều phải thêm lại.', metric: 'Thời gian chu kỳ và số lỗi so với 14 ngày trước', kill: 'Dừng nếu lỗi tăng hơn 20%.' },
    outputs: ['Bản phân rã nguyên lý gốc cho mô hình kinh doanh chính', 'Một quy trình đã thiết kế lại (System Asset)', 'Ba câu JTBD có bằng chứng phỏng vấn'],
    kpis: [{ name: 'Phiên Thinking OS hoàn tất', target: '≥ 3' }, { name: 'Phỏng vấn khách hàng', target: '≥ 4' }, { name: 'Giảm thời gian chu kỳ', target: '≥ 25%' }],
    weeks: [
      w('Tách sự thật khỏi giả định', 'Phân rã vấn đề lớn nhất trong Thinking OS.', 'Hoàn thành phiên First Principles với 6 phát biểu trở lên', ['Viết mọi giả định đang nâng đỡ kế hoạch quý.', 'Đánh dấu giả định chưa có bằng chứng.']),
      w('Quay về khách hàng', 'Tìm nhu cầu gốc bằng phỏng vấn JTBD.', 'Hoàn thành 4 cuộc phỏng vấn và 1 câu JTBD', ['Phỏng vấn người vừa mua và người đã rời đi.', 'Ghi nguyên văn, tách phần diễn giải.']),
      w('Xoá trước khi tối ưu', 'Chạy thử nghiệm xoá 30% quy trình.', 'Quy trình rút gọn đang chạy thật', ['Ghi tên người đặt ra từng yêu cầu.', 'Kiểm tra lý do tồn tại trước khi bỏ.']),
      w('Thiết kế lại', 'Viết phiên bản mới của quy trình hoặc đề nghị giá trị.', 'Lưu quy trình mới thành System Asset và xong Monthly Review', ['So sánh số liệu trước và sau.', 'Quyết định giữ, sửa hay hoàn nguyên.']),
    ],
    review: ['Giả định nào bị bác bỏ tháng này?', 'Phần nào của quy trình đã xoá mà không ai nhớ?', 'Vấn đề nào không đáng dùng nguyên lý gốc?'],
  },
  {
    month: 3, quarter: 1, title: 'Decision Intelligence', subtitle: 'Ra quyết định có quy trình', question: 'Nếu không biết kết quả, tôi sẽ chấm quyết định này bao nhiêu?',
    goals: ['Phân loại và xử lý quyết định theo mức đảo ngược.', 'Ghi 10 quyết định có xác suất và ngày đánh giá lại.', 'Tách chất lượng quy trình khỏi kết quả may rủi.'],
    theory: 'Chất lượng cuộc đời và doanh nghiệp phụ thuộc vào hai yếu tố: chất lượng quyết định và may rủi. Ta chỉ kiểm soát được yếu tố đầu. Quy trình tốt gồm: khung vấn đề đúng, ít nhất ba phương án thật, bằng chứng, xác suất, xét hệ quả cấp hai, chi phí cơ hội và ngày xem lại. Chi phí của quy trình phải tương xứng với mức quan trọng: Type 2 quyết trong 48 giờ, Type 1 được làm pre-mortem. Ghi trước khi biết kết quả là điều không thể thay thế, vì trí nhớ sẽ tự viết lại lịch sử.',
    articles: ['type-1-type-2-decisions', 'decision-quality', 'probabilistic-thinking', 'second-order-thinking', 'opportunity-cost-thinking', 'inversion-thinking', 'sunk-cost-fallacy', 'survivorship-bias', 'duke-probabilistic', 'opportunity-cost-neglect'],
    caseStudy: { title: 'Intel rời mảng chip nhớ', body: 'Năm 1985, Andy Grove hỏi Gordon Moore: nếu ban giám đốc bị thay, CEO mới sẽ làm gì? Câu hỏi giúp họ thoát khỏi chi phí chìm và bản sắc cũ để dồn lực cho bộ vi xử lý. Câu hỏi thảo luận: nếu ngày mai có người thay bạn, họ sẽ dừng việc gì trong tuần đầu tiên?' },
    exercises: ['Phân loại 10 quyết định đang treo thành Type 1/Type 2 và xử lý ngay các Type 2.', 'Chạy pre-mortem 15 phút cho quyết định lớn nhất.', 'Đánh giá lại 5 quyết định cũ vào ma trận bốn ô.'],
    experiment: { title: 'Decision Journal 30 ngày', hypothesis: 'Ghi xác suất trước khi quyết sẽ làm tôi đổi hoặc điều chỉnh ít nhất 2 trong 10 quyết định.', method: 'Dùng Decision Engine cho mọi quyết định trên ngưỡng 5 triệu hoặc 5 giờ.', metric: 'Số quyết định thay đổi nhờ viết ra', kill: 'Rút gọn biểu mẫu nếu mất hơn 20 phút cho quyết định Type 2.' },
    outputs: ['Decision Journal với 10 quyết định', 'Bộ nguyên tắc ra quyết định cá nhân (tối đa 7 nguyên tắc)', 'Danh sách việc dừng của quý'],
    kpis: [{ name: 'Quyết định được ghi', target: '≥ 10' }, { name: 'Chất lượng quy trình trung bình', target: '≥ 70/100' }, { name: 'Quyết định Type 2 xử lý trong 48 giờ', target: '≥ 80%' }],
    weeks: [
      w('Phân loại cửa', 'Dọn các quyết định đang treo.', 'Xử lý ít nhất 5 quyết định Type 2', ['Nhập các quyết định đang treo vào Decision Engine.', 'Đặt hạn 48 giờ cho Type 2.']),
      w('Xác suất và kịch bản', 'Thêm con số vào dự báo.', 'Có 5 quyết định kèm xác suất và ba kịch bản', ['Tìm tỷ lệ nền trước khi đoán.', 'Kiểm tra điều kiện sống sót ở kịch bản xấu.']),
      w('Phản biện', 'Pre-mortem, hệ quả cấp hai, chi phí cơ hội.', 'Hoàn thành pre-mortem cho quyết định Type 1 lớn nhất', ['Mời một người phản đối thật sự.', 'Viết phương án tốt thứ hai.']),
      w('Nguyên tắc và Quarterly Review', 'Rút nguyên tắc và khép lại quý 1.', 'Viết bộ nguyên tắc và xong Quarterly Review', ['Đánh giá lại các quyết định đã có kết quả.', 'Chọn 3 ưu tiên cho quý 2.']),
    ],
    review: ['Tôi quá tự tin hay quá dè dặt?', 'Bước nào của quy trình bị bỏ qua nhiều nhất?', 'Quyết định nào đáng lẽ nên dừng sớm hơn?'],
  },
  {
    month: 4, quarter: 2, title: 'AI & Automation', subtitle: 'Đòn bẩy công nghệ', question: 'Việc nào không nên cần đến tôi nữa?',
    goals: ['Giải phóng ít nhất 5 giờ mỗi tuần khỏi việc lặp lại.', 'Xây một luồng AI có bước kiểm tra của con người.', 'Đặt quy tắc dữ liệu an toàn khi dùng AI.'],
    theory: 'AI và tự động hoá khuếch đại quy trình sẵn có. Quy trình tốt trở nên tốt hơn, quy trình lộn xộn trở nên lộn xộn nhanh hơn. Ưu tiên việc có tần suất cao, đầu vào rõ, hậu quả sai thấp. Với AI tạo sinh, thiết kế theo mẫu: người đặt tiêu chuẩn → AI tạo nháp → người kiểm tra → hệ thống lưu lại phản hồi. Không đưa dữ liệu cá nhân của khách vào công cụ khi chưa rõ chính sách và sự đồng ý.',
    articles: ['technology-leverage', 'engineering-thinking', 'naval-leverage', 'bottleneck-theory', 'pareto-thinking', 'iteration', 'complexity-bias'],
    caseStudy: { title: 'WhatsApp: đội nhỏ, quy mô lớn', body: 'Khoảng 55 người phục vụ khoảng 450 triệu người dùng vào thời điểm bán cho Facebook năm 2014. Họ giữ sản phẩm hẹp, tránh tính năng thừa và chọn công nghệ hợp bài toán. Câu hỏi thảo luận: tính năng hoặc dịch vụ nào bạn nên từ chối để đội nhỏ vẫn phục vụ được gấp 10 lần khách?' },
    exercises: ['Kiểm kê việc lặp lại trong 5 ngày: tần suất × phút × số người.', 'Viết đề bài (brief) chuẩn cho AI: vai trò, bối cảnh, tiêu chuẩn, ví dụ tốt/xấu, định dạng.', 'Lập bảng rủi ro dữ liệu: dữ liệu nào được phép, dữ liệu nào không.'],
    experiment: { title: 'Trợ lý AI cho một đầu ra hàng tuần', hypothesis: 'Quy trình AI nháp + người duyệt giảm 50% thời gian mà điểm chất lượng không giảm.', method: 'Chọn một đầu ra lặp lại, làm 6 lần theo quy trình mới, chấm mù so với cách cũ.', metric: 'Phút cho mỗi đầu ra và điểm chất lượng theo tiêu chí', kill: 'Dừng nếu có lỗi sự thật lọt tới khách.' },
    outputs: ['Hai luồng tự động hoá đang chạy', 'Thư viện brief AI có phiên bản', 'Quy tắc sử dụng AI và dữ liệu một trang'],
    kpis: [{ name: 'Giờ tiết kiệm mỗi tuần', target: '≥ 5 giờ' }, { name: 'Luồng tự động đang chạy', target: '≥ 2' }, { name: 'Tỷ lệ đầu ra AI được duyệt lần đầu', target: '≥ 70%' }],
    weeks: [
      w('Kiểm kê', 'Đo việc lặp lại và chọn mục tiêu.', 'Có bảng kiểm kê và chọn 2 việc ưu tiên', ['Ghi mọi việc lặp trên 10 phút.', 'Chấm trong Leverage Radar.']),
      w('Chuẩn hoá', 'Viết quy trình và tiêu chuẩn trước khi tự động hoá.', 'SOP của 2 việc được viết và làm thử', ['Xoá bước thừa trước.', 'Viết mẫu tốt và chưa tốt.']),
      w('Xây và thử', 'Xây luồng nhỏ nhất, chạy song song với cách cũ.', 'Luồng đầu tiên chạy thật 5 lần', ['Thêm bước kiểm tra của người.', 'Ghi mọi trường hợp lỗi.']),
      w('Đưa vào vận hành', 'Gắn người sở hữu, cảnh báo lỗi, đo giờ tiết kiệm.', 'Hai luồng có người sở hữu, xong Monthly Review', ['Lưu thành System Asset.', 'Quyết định dùng giờ tiết kiệm vào đâu.']),
    ],
    review: ['Giờ tiết kiệm được đã dùng vào việc gì?', 'Luồng nào dễ hỏng nhất?', 'Tự động hoá nào nên bỏ?'],
  },
  {
    month: 5, quarter: 2, title: 'System Architecture', subtitle: 'Kiến trúc hệ thống', question: 'Nếu tôi nghỉ 30 ngày, điều gì sẽ gãy trước?',
    goals: ['Vẽ được bản đồ hệ thống doanh nghiệp và điểm nghẽn hiện tại.', 'Giảm số quyết định phải qua bạn.', 'Có bảng chỉ số vận hành tối giản.'],
    theory: 'Doanh nghiệp là mạng các dòng chảy: khách, công việc, tiền, thông tin. Kết quả do cấu trúc tạo ra, nên thay người mà không đổi cấu trúc thường cho kết quả cũ. Tháng này đi từ điểm nghẽn: chỉ một ràng buộc quyết định đầu ra tại một thời điểm. Cải tiến ngoài điểm nghẽn tạo cảm giác bận rộn chứ không tạo kết quả. Sau đó thiết kế vòng phản hồi: ai thấy số nào, khi nào, và được phép làm gì.',
    articles: ['systems-thinking', 'bottleneck-theory', 'systems-dynamics', 'reinforcing-feedback-loops', 'feedback-loops', 'value-chain', 'system-assets', 'high-standards', 'dalio-principles'],
    caseStudy: { title: 'Toyota và dây andon', body: 'Cho phép công nhân dừng dây chuyền có vẻ tốn kém nhưng chặn lỗi tại nguồn và bắt buộc sửa nguyên nhân gốc. Toyota thay đổi quyền hạn và luồng thông tin thay vì kêu gọi cẩn thận hơn. Câu hỏi thảo luận: ai trong đội bạn được quyền "kéo dây" khi thấy lỗi, và điều gì xảy ra với họ sau đó?' },
    exercises: ['Vẽ dòng công việc từ khách hỏi đến thu tiền, đếm việc đang chờ ở từng khâu.', 'Bài kiểm tra 30 ngày vắng mặt: liệt kê điều sẽ gãy và nguyên nhân.', 'Thiết kế bảng 7 chỉ số, mỗi chỉ số có chủ, ngưỡng và hành động.'],
    experiment: { title: 'Ba ngày không phê duyệt', hypothesis: 'Với tiêu chuẩn rõ, đội tự quyết được 80% việc đang chờ tôi duyệt.', method: 'Viết tiêu chuẩn, trao quyền trong 3 ngày, hậu kiểm từng quyết định.', metric: 'Tỷ lệ quyết định đạt chuẩn khi hậu kiểm', kill: 'Thu lại quyền với loại việc có lỗi gây thiệt hại trên ngưỡng đã đặt.' },
    outputs: ['Bản đồ hệ thống một trang', 'Năm SOP có người sở hữu', 'Bảng chỉ số vận hành'],
    kpis: [{ name: 'SOP được dùng thật', target: '≥ 5' }, { name: 'Giảm số việc chờ bạn duyệt', target: '≥ 50%' }, { name: 'System Independence', target: 'tăng ≥ 1 điểm' }],
    weeks: [
      w('Lập bản đồ', 'Vẽ dòng khách, việc, tiền, thông tin.', 'Bản đồ hệ thống và điểm nghẽn được xác định bằng số', ['Đếm hàng chờ 5 ngày.', 'Làm bài kiểm tra vắng mặt.']),
      w('Khai thác điểm nghẽn', 'Gỡ việc không cần thiết khỏi khâu hẹp nhất.', 'Thông lượng tại điểm nghẽn tăng đo được', ['Bỏ hai việc khỏi điểm nghẽn.', 'Cho khâu trước chạy theo nhịp của nó.']),
      w('Tiêu chuẩn và quyền hạn', 'Viết SOP và trao quyền.', 'Hoàn thành thử nghiệm ba ngày không phê duyệt', ['Viết tiêu chuẩn đầu ra.', 'Dùng thang giao quyền 5 cấp.']),
      w('Vòng phản hồi', 'Thiết kế bảng chỉ số và nhịp họp.', 'Bảng 7 chỉ số chạy đủ một tuần, xong Monthly Review', ['Mỗi chỉ số một người chủ.', 'Bỏ báo cáo không dẫn tới hành động.']),
    ],
    review: ['Điểm nghẽn đã dời đi đâu?', 'Quyết định nào vẫn phải qua tôi, vì sao?', 'SOP nào không ai dùng?'],
  },
  {
    month: 6, quarter: 2, title: 'Asymmetric Experiments', subtitle: 'Thử nghiệm bất đối xứng', question: 'Nếu sai tôi mất bao nhiêu, nếu đúng tôi được gì?',
    goals: ['Vận hành danh mục 4–6 thử nghiệm nhỏ có điểm dừng.', 'Tìm ít nhất một cơ hội được kiểm chứng.', 'Rút ngắn chu kỳ học xuống dưới 14 ngày.'],
    theory: 'Khi chưa biết điều gì hiệu quả, chiến lược tốt là nhiều cược nhỏ có trần thiệt hại và không có trần lợi ích. Mỗi thử nghiệm phải kiểm tra giả định quan trọng nhất, có ngưỡng thành công và điểm dừng viết trước. Danh mục cần đa dạng thật: khác kênh, khác khách, khác mô hình. Phần khó nhất là hai hành động ngược nhau: dừng dứt khoát cái thua và dồn lực vào cái thắng.',
    articles: ['asymmetric-leverage', 'upside-vs-downside', 'risk-limitation', 'small-bets', 'optionality', 'non-linear-returns', 'power-law-thinking', 'lean-startup', 'local-maximum-trap'],
    caseStudy: { title: 'Video thử nghiệm của Dropbox', body: 'Trước khi sản phẩm sẵn sàng rộng rãi, Drew Houston đăng một video minh hoạ. Theo The Lean Startup, danh sách chờ tăng từ 5.000 lên 75.000 người sau một đêm. Chi phí nhỏ, thông tin lớn, và nếu không ai quan tâm thì thiệt hại gần như bằng không. Câu hỏi thảo luận: phiên bản "video" cho ý tưởng của bạn là gì?' },
    exercises: ['Chấm điểm 10 ý tưởng trong Leverage Radar, chọn 4 ý tưởng khác nhau thật sự.', 'Viết giả thuyết, thước đo, kill criteria cho từng thử nghiệm.', 'Lập bảng danh mục: tổng thiệt hại tối đa nếu tất cả cùng thất bại.'],
    experiment: { title: 'Danh mục 4 cược × 14 ngày', hypothesis: 'Ít nhất 1 trong 4 thử nghiệm đạt ngưỡng để đầu tư gấp ba.', method: 'Chạy song song, tổng ngân sách không quá 5% nguồn lực quý.', metric: 'Số thử nghiệm vượt ngưỡng đặt trước', kill: 'Mỗi thử nghiệm dừng theo điều kiện riêng, không gia hạn quá một lần.' },
    outputs: ['Danh mục thử nghiệm có kết quả', 'Một cơ hội ở trạng thái Validated', 'Mẫu thiết kế thử nghiệm dùng chung'],
    kpis: [{ name: 'Thử nghiệm hoàn tất', target: '≥ 4' }, { name: 'Thời gian mỗi vòng', target: '≤ 14 ngày' }, { name: 'Cơ hội được kiểm chứng', target: '≥ 1' }],
    weeks: [
      w('Săn cơ hội', 'Thu thập và chấm điểm 10 ý tưởng.', '10 cơ hội trong Leverage Radar, chọn 4', ['Tìm ở phần thua, phần chờ và phần lặp lại.', 'Đọc điểm yếu trước điểm mạnh.']),
      w('Thiết kế cược', 'Viết giả thuyết và điểm dừng, khởi động.', '4 thử nghiệm đang chạy', ['Kiểm tra tổng thiệt hại tối đa.', 'Giao người theo dõi điểm dừng.']),
      w('Chạy và quan sát', 'Thu dữ liệu, không can thiệp sớm.', 'Đủ dữ liệu để quyết 4 thử nghiệm', ['Ghi quan sát hằng ngày.', 'Áp quy tắc 24 giờ trước khi sửa.']),
      w('Dừng hoặc dồn lực', 'Quyết định, rút bài học, Quarterly Review.', 'Quyết định cho cả 4 thử nghiệm và xong Quarterly Review', ['Nhân ba nguồn lực cho cược thắng.', 'Tạo Business Project từ cơ hội tốt nhất.']),
    ],
    review: ['Thử nghiệm nào dạy tôi nhiều nhất?', 'Tôi có gia hạn cho cược thua không?', 'Tôi đã dồn lực đủ mạnh cho cược thắng chưa?'],
  },
  {
    month: 7, quarter: 3, title: 'Knowledge & Data', subtitle: 'Tri thức và dữ liệu', question: 'Tôi đã biết điều gì mà tổ chức chưa biết?',
    goals: ['Hệ thống hoá tri thức cốt lõi thành tài sản tìm lại được.', 'Có nguồn dữ liệu khách hàng tin cậy và hợp pháp.', 'Dùng dữ liệu để đổi ít nhất 2 quyết định.'],
    theory: 'Tri thức chỉ tích luỹ khi được lưu, nối và dùng lại. Quy trình bốn bước: bắt lấy, trừu tượng hoá, đóng gói, phân phối. Dữ liệu cũng vậy: ít trường nhưng đúng hơn nhiều trường mà sai. Bắt đầu từ quyết định cần đưa ra, rồi mới hỏi cần dữ liệu gì. Luôn xem trung vị bên cạnh trung bình và hỏi dữ liệu đã bị lọc bởi điều gì.',
    articles: ['experience-to-asset', 'knowledge-assets', 'mental-models', 'latticework', 'compounding', 'specific-knowledge', 'survivorship-bias', 'power-law', 'pareto-principle'],
    caseStudy: { title: 'Abraham Wald và dữ liệu vắng mặt', body: 'Wald nhận ra dữ liệu vết đạn chỉ đến từ máy bay trở về. Thông tin giá trị nhất nằm ở phần không quan sát được. Câu hỏi thảo luận: báo cáo hiện tại của bạn thiếu nhóm nào: khách không mua, khách rời đi, hay nhân viên đã nghỉ?' },
    exercises: ['Viết 10 nguyên tắc nghề nghiệp có điều kiện áp dụng và bằng chứng.', 'Kiểm tra dữ liệu khách hàng: đủ, đúng, mới, có đồng ý.', 'Viết case study cho 3 dự án, có số liệu trước và sau.'],
    experiment: { title: 'Thư viện dùng trong lúc làm', hypothesis: 'Gắn tri thức vào đúng bước quy trình sẽ tăng số lần dùng gấp ba so với để trong thư mục.', method: 'Chọn 5 tài liệu, gắn liên kết vào checklist công việc trong 21 ngày.', metric: 'Số lần dùng ghi trong Compounding Engine', kill: 'Bỏ tài liệu nào không được dùng sau 21 ngày.' },
    outputs: ['Sổ nguyên tắc nghề nghiệp', 'Ba case study có số liệu', 'Bảng dữ liệu khách hàng sạch và quy tắc sử dụng'],
    kpis: [{ name: 'Tài sản tri thức mới', target: '≥ 5' }, { name: 'Lượt dùng lại tài sản', target: '≥ 15' }, { name: 'Quyết định thay đổi nhờ dữ liệu', target: '≥ 2' }],
    weeks: [
      w('Khai quật', 'Rút tri thức từ 6 tháng nhật ký, quyết định, thử nghiệm.', 'Danh sách 20 bài học được chắt lọc', ['Đọc lại các mục Bài học.', 'Gộp trùng, bỏ điều hiển nhiên.']),
      w('Cấu trúc', 'Viết nguyên tắc và nối các ý.', 'Sổ nguyên tắc 10 mục', ['Mỗi nguyên tắc một phản ví dụ.', 'Nối với mô hình tư duy.']),
      w('Dữ liệu', 'Dọn và kiểm tra dữ liệu khách hàng.', 'Bảng dữ liệu đạt chuẩn và 1 phân tích Pareto', ['Bắt đầu từ quyết định cần ra.', 'Rà soát sự đồng ý và quyền riêng tư.']),
      w('Đóng gói', 'Xuất bản case study, gắn tri thức vào quy trình.', '3 case study hoàn tất, xong Monthly Review', ['Xin phép khách trước khi công bố.', 'Đếm lượt dùng.']),
    ],
    review: ['Tài sản nào được dùng nhiều nhất?', 'Tri thức nào vẫn chỉ nằm trong đầu tôi?', 'Dữ liệu nào tôi thu thập mà không dùng?'],
  },
  {
    month: 8, quarter: 3, title: 'Brand & Distribution', subtitle: 'Thương hiệu và phân phối', question: 'Khi có vấn đề này, người ta có nghĩ đến tôi đầu tiên không?',
    goals: ['Có định vị rõ cho một nhóm khách hẹp.', 'Xây kênh sở hữu tăng đều mỗi tuần.', 'Có hệ thống tái sử dụng nội dung.'],
    theory: 'Thương hiệu là ký ức đáng tin trong đầu người khác; phân phối là đường ngắn nhất đến họ. Cả hai tích luỹ chậm rồi nhanh. Nguyên tắc: hẹp trước, rộng sau; bền trước, thời sự sau; kênh sở hữu là đích, nền tảng thuê là đường. Kết quả nội dung theo luật luỹ thừa nên cần đủ lượt thử và phản ứng nhanh khi có ngoại lệ.',
    articles: ['media-leverage', 'distribution-assets', 'zero-to-one', 'things-that-dont-change', 'customer-obsession', 'network-effects', 'flywheel-effect', 'digital-assets', 'accountability'],
    caseStudy: { title: 'Cẩm nang Michelin', body: 'Một hãng lốp xe tạo ra nội dung hữu ích cho người lái xe từ năm 1900, không phải quảng cáo lốp. Nội dung phục vụ hành vi (đi xa hơn) có lợi cho sản phẩm. Câu hỏi thảo luận: nội dung nào giúp khách làm nhiều hơn điều khiến họ cần bạn?' },
    exercises: ['Viết câu định vị: cho ai, vấn đề gì, khác biệt nào, bằng chứng gì.', 'Lập ma trận 30 chủ đề: câu hỏi của khách × giai đoạn mua.', 'Liệt kê 20 đối tác có chung khách và đề xuất giá trị cho 5 đối tác.'],
    experiment: { title: 'Một ý, năm định dạng', hypothesis: 'Tái sử dụng một nội dung gốc thành 5 định dạng giảm 60% thời gian mỗi nội dung và không giảm tương tác.', method: 'Mỗi tuần một nội dung gốc, cắt thành 5 định dạng trong 4 tuần.', metric: 'Phút cho mỗi nội dung, số liên hệ mới từ kênh sở hữu', kill: 'Đổi chủ đề nếu 3 tuần liên tiếp không có phản hồi từ khách mục tiêu.' },
    outputs: ['Trang định vị và thông điệp', 'Thư viện 12 nội dung bền vững', 'Danh sách liên hệ có sự đồng ý và chuỗi email chào mừng'],
    kpis: [{ name: 'Liên hệ mới trên kênh sở hữu', target: 'tăng mỗi tuần' }, { name: 'Nội dung gốc xuất bản', target: '≥ 4' }, { name: 'Cuộc trò chuyện với đối tác', target: '≥ 5' }],
    weeks: [
      w('Định vị', 'Chọn nhóm hẹp và lời hứa cụ thể.', 'Câu định vị được 5 khách xác nhận là dễ hiểu', ['Dùng lại câu JTBD ở tháng 2.', 'Thử nói trong 10 giây.']),
      w('Nội dung gốc', 'Sản xuất theo lô, tái sử dụng.', '2 nội dung gốc và 10 bản phái sinh', ['Chọn câu hỏi còn đúng sau 2 năm.', 'Viết từ case study tháng 7.']),
      w('Kênh sở hữu', 'Tạo lý do để lại liên hệ.', 'Trang đăng ký và chuỗi 4 email hoạt động', ['Nói rõ người ta sẽ nhận gì.', 'Tôn trọng quyền huỷ nhận.']),
      w('Đối tác', 'Mở rộng qua người có chung khách.', '5 cuộc trò chuyện và 1 hợp tác thử, xong Monthly Review', ['Bắt đầu bằng cho đi.', 'Phân tích ngoại lệ trong nội dung.']),
    ],
    review: ['Nội dung nào là ngoại lệ, vì sao?', 'Tỷ lệ khách từ kênh sở hữu là bao nhiêu?', 'Tôi đang thu hút đúng người không?'],
  },
  {
    month: 9, quarter: 3, title: 'Product & IP', subtitle: 'Sản phẩm và sở hữu trí tuệ', question: 'Người khác có giao được giá trị này mà không cần tôi?',
    goals: ['Đóng gói một dịch vụ thành sản phẩm có phạm vi và giá cố định.', 'Đặt tên và hệ thống hoá phương pháp riêng.', 'Bán thử cho ít nhất 3 khách.'],
    theory: 'Sản phẩm hoá tách giá trị khỏi giờ công. Bắt đầu từ phần lặp lại trên 70% của các dự án đã thành công, chọn một khách – một vấn đề – một kết quả, rồi khoá phạm vi. IP là lớp bảo vệ: tên phương pháp, tài liệu, quyền sở hữu trong hợp đồng, nhãn hiệu. Viết PR/FAQ trước khi làm, và bán trước khi hoàn thiện.',
    articles: ['productization', 'ip-leverage', 'working-backwards', 'product-market-fit', 'business-model-innovation', 'recurring-revenue', 'economic-assets', 'working-backwards-model'],
    caseStudy: { title: 'Arm: bán thiết kế, không bán chip', body: 'Arm cấp phép kiến trúc bộ xử lý và nhận phí bản quyền trên mỗi chip do đối tác sản xuất. Công ty tập trung vào phần tạo khác biệt và để đối tác gánh vốn sản xuất. Câu hỏi thảo luận: phần nào trong giá trị của bạn có thể cấp phép cho người khác thực hiện?' },
    exercises: ['Phân tích 10 dự án gần nhất để tìm phần lặp lại.', 'Viết PR/FAQ và trang bán hàng một trang có phần "không bao gồm".', 'Lập bản đồ IP: tài sản, ai sở hữu, tình trạng bảo hộ.'],
    experiment: { title: 'Bán trước 3 suất', hypothesis: 'Ít nhất 3 trong 15 khách phù hợp sẽ trả tiền cho gói cố định trước khi tài liệu hoàn chỉnh.', method: 'Chào trực tiếp bằng trang một trang, nói rõ là đợt đầu, có hoàn tiền.', metric: 'Số khách trả tiền và lý do từ chối', kill: 'Nếu dưới 1 trong 15, quay lại phỏng vấn thay vì xây tiếp.' },
    outputs: ['Gói sản phẩm có quy trình giao hàng', 'Tài liệu phương pháp mang tên riêng', 'Bản đồ IP và việc pháp lý cần làm'],
    kpis: [{ name: 'Khách mua gói', target: '≥ 3' }, { name: 'Giờ cá nhân mỗi lần giao', target: 'giảm ≥ 40%' }, { name: 'Phương pháp được tài liệu hoá', target: '1' }],
    weeks: [
      w('Tìm phần lặp lại', 'Phân tích dự án cũ, chọn vấn đề.', 'Phạm vi gói và PR/FAQ bản đầu', ['Chọn một khách, một vấn đề, một kết quả.', 'Viết điều không bao gồm.']),
      w('Chào bán', 'Bán trước khi hoàn thiện.', 'Đã chào 15 khách phù hợp', ['Ghi nguyên văn lý do từ chối.', 'Không giảm giá, chỉ đổi phạm vi.']),
      w('Giao hàng', 'Giao cho khách đầu, viết quy trình.', 'Một lần giao hoàn chỉnh theo SOP', ['Đo giờ từng bước.', 'Để người khác làm ít nhất 2 bước.']),
      w('Bảo hộ và rà soát quý', 'Đặt tên phương pháp, rà quyền sở hữu.', 'Bản đồ IP và xong Quarterly Review', ['Kiểm tra tên trước khi quảng bá.', 'Hỏi chuyên gia pháp lý về đăng ký.']),
    ],
    review: ['Vì sao khách không mua?', 'Bước nào vẫn cần tôi?', 'Gói này có nên trở thành định kỳ?'],
  },
  {
    month: 10, quarter: 4, title: 'Exponential Growth', subtitle: 'Tăng trưởng phi tuyến', question: 'Động cơ nào của tôi tự quay?',
    goals: ['Vận hành một bánh đà tăng trưởng có số liệu từng khâu.', 'Biết kinh tế đơn vị trước khi tăng lực.', 'Mở rộng một cơ hội đã kiểm chứng.'],
    theory: 'Tăng trưởng phi tuyến đến từ vòng lặp củng cố, không đến từ cố gắng nhiều hơn. Trước khi tăng lực, kiểm tra ba điều: giữ chân khách ổn định, kinh tế đơn vị dương, và hệ thống chịu được gấp đôi tải. Tìm trước vòng cân bằng sẽ chặn bạn: năng lực giao hàng, tiền mặt, chất lượng, sự chú ý. "Phi tuyến" là hình dạng của cơ chế, không phải lời hứa tăng vô hạn.',
    articles: ['flywheel', 'compounding', 'capital-leverage', 'reinforcing-feedback-loops', 'network-effects', 'non-linear-returns', 'product-market-fit', 'recurring-revenue', 'long-term-thinking'],
    caseStudy: { title: 'Bánh đà Amazon', body: 'Trải nghiệm tốt thu hút lượt truy cập, lượt truy cập thu hút người bán, người bán mở rộng lựa chọn, lựa chọn cải thiện trải nghiệm; quy mô hạ chi phí và cho phép giảm giá. Mỗi khâu đo được và củng cố khâu sau. Câu hỏi thảo luận: trong vòng của bạn, mũi tên nào mới chỉ là mong muốn?' },
    exercises: ['Gắn số liệu cho từng khâu bánh đà, tìm khâu yếu nhất.', 'Tính CAC, biên gộp, LTV, thời gian hoàn vốn, điểm cân bằng khách hàng.', 'Mô phỏng tải gấp đôi: khâu nào gãy, ở tuần thứ mấy?'],
    experiment: { title: 'Tăng lực có kiểm soát', hypothesis: 'Tăng 30% nguồn lực cho khâu yếu nhất làm cả vòng nhanh hơn ít nhất 15%.', method: 'Chạy 30 ngày, giữ nguyên các khâu khác.', metric: 'Thời gian một vòng và chi phí biên mỗi khách', kill: 'Dừng tăng nếu chi phí biên vượt 1,5 lần chi phí trung bình.' },
    outputs: ['Bảng số liệu bánh đà', 'Mô hình kinh tế đơn vị', 'Kế hoạch mở rộng có ngưỡng dừng'],
    kpis: [{ name: 'Tốc độ vòng bánh đà', target: 'nhanh hơn ≥ 15%' }, { name: 'Thời gian hoàn vốn', target: 'biết rõ và giảm' }, { name: 'Tỷ lệ rời', target: 'không tăng khi mở rộng' }],
    weeks: [
      w('Đo động cơ', 'Gắn số cho bánh đà.', 'Bảng số liệu đủ các khâu', ['Dùng dữ liệu thật 90 ngày.', 'Xác định mũi tên yếu nhất.']),
      w('Kinh tế đơn vị', 'Tính lãi lỗ trên từng khách.', 'Mô hình kinh tế đơn vị được kiểm tra', ['Tách theo phân khúc.', 'Thử kịch bản doanh thu giảm 30%.']),
      w('Tăng lực', 'Chạy thử nghiệm mở rộng.', 'Tăng 30% lực cho khâu yếu nhất', ['Theo dõi chi phí biên mỗi tuần.', 'Theo dõi chất lượng giao hàng.']),
      w('Gỡ giới hạn', 'Xử lý vòng cân bằng sắp chặn.', 'Kế hoạch gỡ giới hạn đầu tiên, xong Monthly Review', ['Mô phỏng tải gấp đôi.', 'Quyết định mở rộng tiếp hay củng cố.']),
    ],
    review: ['Tăng trưởng có làm chất lượng giảm không?', 'Vòng cân bằng nào đang siết?', 'Tôi mở rộng vì dữ liệu hay vì hưng phấn?'],
  },
  {
    month: 11, quarter: 4, title: 'Leadership & Delegation', subtitle: 'Lãnh đạo và trao quyền', question: 'Tôi đang tạo người làm theo hay người ra quyết định?',
    goals: ['Trao quyền ít nhất 3 kết quả cho người khác sở hữu.', 'Rút khỏi vận hành hằng ngày ở một mảng.', 'Xây nhịp phản hồi thẳng thắn và tôn trọng.'],
    theory: 'Uỷ quyền không phải là đẩy việc, mà là chuyển quyền sở hữu kết quả kèm bối cảnh, tiêu chuẩn và quyền hạn. Tăng dần theo cấp: làm theo → đề xuất → quyết sau khi hỏi → quyết rồi báo → tự quyết. Nơi lỗi xảy ra, sửa hệ thống trước khi trách người. An toàn tâm lý, nghĩa là mọi người dám nói ra sai sót, là điều kiện để thông tin xấu đến với bạn sớm.',
    articles: ['people-leverage', 'accountability', 'radical-transparency', 'high-standards', 'day-1-mentality', 'authority-bias', 'dalio-principles', 'zero-sum-thinking'],
    caseStudy: { title: 'Project Aristotle của Google', body: 'Google nghiên cứu hơn 180 đội để tìm điều làm nên đội hiệu quả. Yếu tố nổi bật nhất là an toàn tâm lý: thành viên thấy an toàn khi nêu câu hỏi, thừa nhận lỗi hoặc đưa ý tưởng mới; cách cả đội phối hợp quan trọng hơn việc đội gồm những ai. Câu hỏi thảo luận: lần gần nhất có người trong đội nói với bạn tin xấu sớm là khi nào, và bạn phản ứng ra sao?' },
    exercises: ['Lập bản đồ uỷ quyền: mọi kết quả bạn sở hữu × cấp uỷ quyền hiện tại × cấp mục tiêu.', 'Viết bản giao quyền cho 3 kết quả: bối cảnh, tiêu chuẩn, quyền hạn, nhịp báo cáo.', 'Hỏi từng người trong đội: "tôi nên ngừng làm gì?"'],
    experiment: { title: 'Một tuần vắng mặt có kế hoạch', hypothesis: 'Mảng đã trao quyền vận hành bình thường 5 ngày không cần tôi.', method: 'Vắng mặt khỏi một mảng trong 5 ngày làm việc, chỉ nhận liên hệ khẩn cấp theo định nghĩa trước.', metric: 'Số lần phải can thiệp, chỉ số vận hành', kill: 'Quay lại nếu có rủi ro an toàn, pháp lý hoặc mất khách lớn.' },
    outputs: ['Ba bản giao quyền đang chạy', 'Bản đồ uỷ quyền', 'Nhịp 1:1 và phản hồi cố định'],
    kpis: [{ name: 'Kết quả được chuyển chủ', target: '≥ 3' }, { name: 'Giờ vận hành của bạn', target: 'giảm ≥ 30%' }, { name: 'Số lần can thiệp khi vắng mặt', target: '≤ 2' }],
    weeks: [
      w('Bản đồ uỷ quyền', 'Thấy rõ mình đang giữ gì.', 'Bản đồ uỷ quyền hoàn chỉnh', ['Ghi lại vì sao chưa giao.', 'Chọn 3 kết quả.']),
      w('Giao quyền sở hữu', 'Chuyển kết quả, không chuyển đầu việc.', '3 bản giao quyền được thống nhất', ['Người nhận nhắc lại bằng lời của họ.', 'Thống nhất ngưỡng phải hỏi.']),
      w('Huấn luyện', 'Phản hồi, để người khác tự nghĩ.', 'Mỗi người có 1 buổi 1:1', ['Hỏi trước khi khuyên.', 'Khen việc báo tin xấu sớm.']),
      w('Vắng mặt', 'Kiểm tra hệ thống khi không có bạn.', 'Hoàn thành tuần vắng mặt và xong Monthly Review', ['Định nghĩa khẩn cấp trước.', 'Sửa hệ thống tại chỗ gãy.']),
    ],
    review: ['Tôi đã lấy lại việc nào đã giao?', 'Ai lớn lên nhiều nhất tháng này?', 'Chỗ gãy khi tôi vắng cho biết điều gì về hệ thống?'],
  },
  {
    month: 12, quarter: 4, title: 'Annual Evolution', subtitle: 'Tổng kết và thiết kế năm tiếp theo', question: 'Điều gì đáng tích luỹ thêm 10 năm nữa?',
    goals: ['Có báo cáo tiến hoá 365 ngày dựa trên dữ liệu.', 'Chọn ít việc hơn nhưng quan trọng hơn cho năm sau.', 'Chuyển hệ điều hành cá nhân sang phiên bản 2.'],
    theory: 'Tổng kết tốt không phải là liệt kê thành tích mà là cập nhật mô hình về bản thân và thế giới. So sánh với baseline tháng 1, tách phần do quy trình và phần do may rủi, tìm vài đòn bẩy tạo ra phần lớn kết quả. Thiết kế năm sau bắt đầu bằng việc dừng: chiến lược là chọn điều sẽ không làm. Giữ chỗ trống cho cơ hội chưa biết.',
    articles: ['long-term-thinking-method', 'things-that-dont-change', 'munger-inversion', 'opportunity-cost-thinking', 'pareto-thinking', 'judgment', 'long-term-thinking', 'latticework', 'optionality', 'zero-to-one'],
    caseStudy: { title: 'AWS và sự kiên nhẫn có bằng chứng', body: 'Amazon ra mắt AWS năm 2006 và chỉ công bố riêng kết quả năm 2015. Kiên nhẫn đi cùng dấu hiệu sớm: người dùng tăng đều. Câu hỏi thảo luận: hạt giống nào của năm nay có dấu hiệu sớm đủ tốt để kiên nhẫn thêm 5 năm?' },
    exercises: ['Đọc lại toàn bộ Weekly Review, đánh dấu 10 bước ngoặt.', 'Phân tích 80/20: hoạt động nào tạo ra phần lớn kết quả năm nay?', 'Viết thư từ bản thân 5 năm sau gửi cho hiện tại.'],
    experiment: { title: 'Năm tiếp theo trong 30 ngày', hypothesis: 'Chạy thử nhịp và ưu tiên của năm sau trong 30 ngày sẽ lộ ra ít nhất 2 cam kết không thực tế.', method: 'Áp dụng lịch, giới hạn cam kết và bảng chỉ số mới ngay trong tháng 12.', metric: 'Số ngày giữ được nhịp, số cam kết bị loại', kill: 'Giảm một nửa cam kết nếu không giữ được 60% số ngày.' },
    outputs: ['Annual Review 365 ngày', 'Chiến lược một trang cho năm tiếp theo', 'Bản sao lưu dữ liệu và thư viện tài sản đã dọn'],
    kpis: [{ name: '7 chỉ số so với baseline', target: 'có số liệu đầy đủ' }, { name: 'Ưu tiên năm sau', target: '≤ 3' }, { name: 'Việc dừng hẳn', target: '≥ 5' }],
    weeks: [
      w('Thu thập bằng chứng', 'Đọc lại dữ liệu cả năm.', 'Báo cáo Analytics cả năm và 10 bước ngoặt', ['Xem trước khi diễn giải.', 'So với baseline tháng 1.']),
      w('Diễn giải', 'Tìm đòn bẩy, mẫu hình, phần may rủi.', 'Phân tích 80/20 của năm', ['Đánh giá lại mọi quyết định có kết quả.', 'Hỏi 3 người góc nhìn của họ.']),
      w('Dừng và chọn', 'Dọn cam kết, chọn 3 ưu tiên.', 'Danh sách dừng và 3 ưu tiên năm sau', ['Chạy inversion cho năm sau.', 'Đóng dự án và tài sản không còn giá trị.']),
      w('Khởi động phiên bản 2', 'Viết chiến lược, đặt nhịp mới.', 'Hoàn thành Annual Review và chiến lược một trang', ['Sao lưu dữ liệu JSON.', 'Đặt ngày bắt đầu chu kỳ mới.']),
    ],
    review: ['Tôi suy nghĩ khác gì so với 12 tháng trước?', 'Ba đòn bẩy nào tạo ra phần lớn kết quả?', 'Điều gì tôi sẽ không làm nữa?'],
  },
]

export const PROGRAM_DAYS = 365
export interface ProgramDay { day: number; month: Month; week: number; dayInMonth: number; articleSlug: string; action: string; finished: boolean }
/** Tháng 1–11 dài 30 ngày, tháng 12 dài 35 ngày = 365. */
export function programDay(startIso: string, iso: string): ProgramDay | null {
  const n = diffDays(iso, startIso) + 1
  if (n < 1) return null
  const day = Math.min(n, PROGRAM_DAYS)
  const mi = Math.min(11, Math.floor((day - 1) / 30))
  const dayInMonth = day - mi * 30
  const month = PROGRAM[mi]
  const week = Math.min(3, Math.floor((dayInMonth - 1) / 7))
  const wk = month.weeks[week]
  return { day, month, week, dayInMonth, articleSlug: month.articles[(dayInMonth - 1) % month.articles.length], action: wk.actions[(dayInMonth - 1) % wk.actions.length], finished: n > PROGRAM_DAYS }
}
export const monthRange = (startIso: string, month: number) => {
  const start = addDays(startIso, (month - 1) * 30)
  return { start, end: addDays(start, month === 12 ? 34 : 29) }
}

export const BLOCK_META = {
  learn: { name: 'LEARN', vi: 'Học', minutes: 10, goal: 'Nắm một nguyên lý đủ rõ để giải thích lại cho người khác.', guide: 'Đọc bài hôm nay. Dừng ở ý khiến bạn không đồng ý hoặc bất ngờ, viết lại bằng lời của mình.', checks: ['Đọc bài học được gợi ý', 'Viết lại ý chính trong 2 câu', 'Ghi một điểm chưa đồng ý hoặc chưa rõ'], placeholder: 'Ý chính theo lời của tôi…' },
  think: { name: 'THINK', vi: 'Nghĩ', minutes: 10, goal: 'Nhìn vấn đề quan trọng nhất hôm nay bằng một góc khác.', guide: 'Viết vấn đề thành một câu hỏi. Áp nguyên lý vừa học vào. Tìm giả định yếu nhất.', checks: ['Viết vấn đề thành một câu hỏi', 'Nêu một giả định cần kiểm chứng', 'Gọi tên thiên kiến có thể mắc'], placeholder: 'Câu hỏi thật sự là…' },
  design: { name: 'DESIGN', vi: 'Thiết kế', minutes: 10, goal: 'Biến suy nghĩ thành một thử nghiệm hoặc bước đi nhỏ, có rủi ro giới hạn.', guide: 'Viết hành động nhỏ nhất kiểm tra được giả định. Thêm thước đo và điểm dừng.', checks: ['Viết giả thuyết', 'Chọn thước đo', 'Đặt điểm dừng'], placeholder: 'Nếu tôi… thì… đo bằng…' },
  execute: { name: 'EXECUTE', vi: 'Thực thi', minutes: 15, goal: 'Hoàn thành một hành động thật, không phải chuẩn bị.', guide: 'Tắt thông báo. Làm phần khó nhất trước. Dừng khi hết giờ và ghi lại kết quả.', checks: ['Tắt thông báo', 'Làm hành động đã thiết kế', 'Ghi kết quả quan sát được'], placeholder: 'Đã làm và thấy…' },
  build: { name: 'BUILD', vi: 'Xây', minutes: 10, goal: 'Để lại một thứ dùng lại được: mẫu, checklist, ghi chú, nội dung.', guide: 'Hỏi: phần nào của việc vừa làm sẽ lặp lại? Đóng gói phần đó, dù mới là bản nháp.', checks: ['Chọn phần sẽ lặp lại', 'Đóng gói thành mẫu hoặc ghi chú', 'Lưu vào Compounding Engine nếu đáng giá'], placeholder: 'Tài sản tạo ra hoặc nâng cấp…' },
  reflect: { name: 'REFLECT', vi: 'Nhìn lại', minutes: 5, goal: 'Rút một bài học và chọn ưu tiên ngày mai.', guide: 'Điều gì khác với dự đoán? Bài học nào có thể thành nguyên tắc? Ngày mai việc nào quan trọng nhất?', checks: ['Viết một bài học', 'So sánh với dự đoán', 'Chọn một ưu tiên ngày mai'], placeholder: 'Điều khác với dự đoán là…' },
} as const
