import { MEGA_FLOOR_BY_ID, MegaPuzzleKind } from './megaFloorsData';
import { getMegaSideQuestHowToSteps } from './megaSideQuests';
import { PuzzleModalType } from './types';

export interface PuzzleGuide {
  title: string;
  goal: string;
  controls: string[];
  rules: string[];
  tip: string;
}

export interface FloorHowToPlay {
  floorTitle: string;
  roomSteps: string[];
  puzzleGuide: PuzzleGuide;
}

/* ==================== PUZZLE GUIDES FOR FLOORS 1–20 MODALS ==================== */

export const MODAL_PUZZLE_GUIDES: Record<Exclude<PuzzleModalType, null | 'mega_puzzle'>, PuzzleGuide> = {
  padlock: {
    title: 'Cách chơi · Ổ Khóa Đồng 4 Số',
    goal: 'Xoay đúng mật mã 4 chữ số để bật tung ổ khóa cửa lên tầng trên.',
    controls: [
      'Nhấn nút mũi tên lên (▲) hoặc xuống (▼) ở từng vòng số để chỉnh từ 0 đến 9.',
      'Sau khi nhập đủ 4 số, nhấn "Thử mở khóa" để kiểm tra.',
    ],
    rules: [
      'Mật mã 4 chữ số được ghép từ 2 manh mối nằm ngay trong phòng (Nhật ký, Đồng hồ và Radio Khẩn Cấp).',
      'Bạn có thể đóng bảng khóa lại để kiểm tra Sổ tay bất kỳ lúc nào.',
    ],
    tip: 'Hãy nghe Radio Khẩn Cấp sau khi cấp điện để biết quy tắc ghép 2 cặp số lại với nhau.',
  },
  gears: {
    title: 'Cách chơi · Tủ 3 Bánh Răng Đồng Tâm',
    goal: 'Xoay cả 3 vòng bánh răng sao cho 3 mũi tên vàng cùng chỉ về vị trí chuẩn 0° (hướng 12 giờ).',
    controls: [
      'Nhấn vào 1 trong 3 nút xoay (Bánh Răng Ngoài, Giữa, Trong).',
      'Nhấn "Đặt lại" nếu muốn quay về trạng thái ban đầu.',
    ],
    rules: [
      'Mỗi nút sẽ xoay đồng thời nhiều hơn 1 bánh răng theo các góc liên kết nhau (ví dụ +90° hoặc -90°).',
      'Khi cả 3 vòng cùng chỉ 0° và sáng ngọc lam, tủ động cơ tự động mở khóa.',
    ],
    tip: 'Thử nhấn từng nút 1 lần và quan sát xem nút đó làm bánh răng nào xoay cùng lúc để phối hợp triệt tiêu độ lệch.',
  },
  circuit: {
    title: 'Cách chơi · Mạch Ống Dây Đồng 4×4',
    goal: 'Xoay các đoạn dây đồng trên bảng 4×4 để tạo một đường dẫn điện liên tục từ Đầu Vào (trái trên) tới Đầu Ra (phải dưới).',
    controls: [
      'Nhấp trực tiếp vào từng ô dây đồng để xoay đoạn dây 90° theo chiều kim đồng hồ.',
    ],
    rules: [
      'Những đoạn dây đã kết nối thông với nguồn điện bên trái sẽ tự phát sáng màu ngọc lam.',
      'Không cần dùng hết tất cả 16 ô — chỉ cần dòng điện chạm được tới cổng Đầu Ra ở góc dưới phải là thắng!',
    ],
    tip: 'Lần theo dòng sáng từ ô đầu vào (hàng 1, cột 1) từng bước một, xoay các đoạn nối tiếp nhau hướng về góc dưới phải.',
  },
  scale: {
    title: 'Cách chơi · Cân Quả Tạ Thủy Lực',
    goal: 'Chia các quả tạ đồng vào Đĩa Trái và Đĩa Phải sao cho tổng trọng lượng hai bên bằng hệt nhau.',
    controls: [
      'Nhấn vào từng quả tạ để chuyển đổi vị trí: Đặt sang Trái → Đặt sang Phải → Bỏ ra ngoài.',
    ],
    rules: [
      'Đĩa Trái luôn có sẵn một khối hàng cố định (không thể gỡ ra).',
      'Bạn phải sử dụng hết toàn bộ số quả tạ đồng ở khay sao cho tổng kg hai đĩa cân bằng tuyệt đối.',
    ],
    tip: 'Cộng tổng trọng lượng khối cố định + tất cả quả tạ rồi chia đôi để biết chính xác số kg mục tiêu cho mỗi đĩa!',
  },
  wave_tuner: {
    title: 'Cách chơi · Máy Dò Sóng Vô Tuyến',
    goal: 'Điều chỉnh 3 thông số sóng (Tần số, Biên độ, Độ lệch pha) để đường sóng vàng của bạn trùng khít lên đường sóng mẫu ngọc lam.',
    controls: [
      'Dùng các nút trừ (−) và cộng (+) hoặc thanh trượt để chỉnh Tần số, Biên độ và Pha.',
    ],
    rules: [
      'Tần số quyết định số đỉnh sóng dày hay thưa; Biên độ quyết định độ cao của sóng; Pha dịch sóng sang trái hoặc phải.',
      'Khi hai đường sóng chồng khít vào nhau 100%, tín hiệu sẽ tự động giải mã.',
    ],
    tip: 'Chỉnh Biên độ (độ cao) và Tần số (số gợn sóng) khớp trước, cuối cùng mới chỉnh Pha để trượt hai sóng khớp hẳn vào nhau.',
  },
  chemistry: {
    title: 'Cách chơi · Đong Hóa Chất 3 Bình (80 / 50 / 30 ml)',
    goal: 'Rót qua lại giữa 3 bình không có vạch chia (80 ml, 50 ml và 30 ml) để tạo ra đúng lượng ml mục tiêu trong bất kỳ bình nào.',
    controls: [
      'Nhấn chọn bình NGUỒN (đang có chất lỏng), sau đó nhấn chọn bình ĐÍCH để rót sang.',
      'Nhấn "Làm lại từ đầu" để đưa toàn bộ 80 ml về lại bình lớn.',
    ],
    rules: [
      'Mỗi lần rót sẽ đổ cho tới khi bình đích đầy hẳn HOẶC bình nguồn cạn sạch — không được rót lửng chừng.',
      'Chỉ cần 1 trong 3 bình đạt đúng chính xác số ml yêu cầu là hoàn thành ngay!',
    ],
    tip: 'Hãy tận dụng hiệu dung tích giữa các bình (ví dụ 50 − 30 = 20 ml, hoặc 80 − 50 = 30 ml) để tạo ra các con số lẻ chục.',
  },
  lights_out: {
    title: 'Cách chơi · Khóa Điện Từ 3×3 (Lights Out)',
    goal: 'Làm bật sáng màu ngọc lam cho cả 9/9 ô trên bảng khóa 3×3 cùng lúc.',
    controls: [
      'Nhấp vào bất kỳ ô nào trên bảng 3×3 để đảo trạng thái bật/tắt.',
      'Nhấn "Đặt lại bảng" để thử lại từ cấu hình ban đầu.',
    ],
    rules: [
      'Khi nhấn một ô, CHÍNH Ô ĐÓ và tối đa 4 ô kề cạnh (Trên, Dưới, Trái, Phải) sẽ cùng bị đảo trạng thái sáng ↔ tối.',
      'Nhấn cùng một ô 2 lần sẽ triệt tiêu tác dụng của chính nó, nên mỗi ô tối đa chỉ cần nhấn 1 lần.',
    ],
    tip: 'Thứ tự nhấn không quan trọng — hãy ưu tiên xử lý các ô tối ở hàng trên bằng cách nhấn ô ngay bên dưới nó ở hàng giữa.',
  },
  sliding_plaque: {
    title: 'Cách chơi · Ghép Bia Đồng Trượt 3×3',
    goal: 'Trượt 8 mảnh đồng mang số từ 1 đến 8 về đúng thứ tự chuẩn (Hàng 1: 1-2-3 · Hàng 2: 4-5-6 · Hàng 3: 7-8-Trống).',
    controls: [
      'Nhấp vào bất kỳ mảnh đồng nào nằm sát cạnh ô trống để trượt mảnh đó vào ô trống.',
    ],
    rules: [
      'Chỉ những mảnh kề ngang hoặc kề dọc với ô trống mới có thể trượt được.',
      'Mọi đề đều được xáo bằng các bước trượt hợp lệ nên luôn 100% giải được.',
    ],
    tip: 'Xếp xong hoàn chỉnh Hàng 1 (1-2-3) trước, sau đó xoay vòng các mảnh còn lại ở 2 hàng dưới để ghép 4-5-6-7-8.',
  },
  morse_decoder: {
    title: 'Cách chơi · Máy Giải Mã Điện Báo Morse',
    goal: 'Nghe/quan sát 4 nhóm tín hiệu chấm (·) và gạch (−), dịch ra 4 chữ cái Latin và nhập từ khóa giải mã.',
    controls: [
      'Nhấn "Phát tín hiệu Morse" để nghe âm thanh tít-tè và nhìn đèn nháy kèm chuỗi chấm-gạch.',
      'Gõ 4 chữ cái không dấu vào ô nhập rồi nhấn "Xác nhận giải mã".',
    ],
    rules: [
      'Mỗi nhóm chấm-gạch cách nhau bằng khoảng nghỉ ứng với đúng 1 chữ cái trong Bảng Tra Mã Morse hiển thị ngay bên dưới.',
      'Bạn có thể phát lại tín hiệu bao nhiêu lần tùy thích.',
    ],
    tip: 'Đối chiếu từng nhóm chấm-gạch một với Bảng Tra Mã Morse ngay trong khung để ghép đủ 4 chữ cái tiếng Việt không dấu.',
  },
  rgb_prism: {
    title: 'Cách chơi · Máy Pha Quang Phổ Ánh Sáng RGB',
    goal: 'Điều chỉnh 3 thanh cường độ ánh sáng Đỏ (R), Lục (G), Lam (B) để pha ra đúng màu sắc mục tiêu qua 3 chặng.',
    controls: [
      'Nhấn nút (−) / (+) ở từng kênh Đỏ, Lục, Lam (mức 0 đến 4) để thay đổi màu sắc pha trộn trực tiếp.',
      'Khi màu pha khớp với màu mẫu, hệ thống tự động chuyển sang chặng kế tiếp.',
    ],
    rules: [
      'Đây là pha trộn ánh sáng cộng: Đỏ + Lục = Vàng · Lục + Lam = Ngọc Lam · Đỏ + Lam = Tím · Đỏ + Lục + Lam = Trắng.',
      'Hoàn thành đủ cả 3 sắc độ mục tiêu để mở cửa lên tầng trên.',
    ],
    tip: 'Nhìn tên và sắc độ màu mẫu bên trái để đoán thành phần màu chính trước, rồi tinh chỉnh nấc 0→4 cho khớp hoàn toàn.',
  },
  caesar_wheel: {
    title: 'Cách chơi · Đĩa Mật Mã Xoay Caesar',
    goal: 'Xoay đĩa bảng chữ cái đúng số nấc dịch chuyển để giải mã dãy 4 chữ cái bí mật về từ gốc.',
    controls: [
      'Dùng nút xoay trái/phải để chỉnh độ dịch chuyển của vòng chữ cái trong và ngoài.',
      'Nhập từ khóa 4 chữ cái đã giải mã vào ô trả lời và nhấn "Giải mã".',
    ],
    rules: [
      'Độ dịch chuyển (+N) và chuỗi mã hóa nằm trong Sổ Dịch Chuyển và Bức Điện Tín trong phòng (và trong Sổ tay).',
      'Khi chỉnh đúng độ dịch chuyển, bạn chỉ cần tra mỗi chữ mã ở vòng ngoài sẽ thấy ngay chữ gốc ở vòng trong.',
    ],
    tip: 'Nếu chữ mã hóa được dịch TIẾN +N chữ cái, thì để giải mã bạn chỉ việc dịch LÙI N bước trong bảng chữ cái A→Z!',
  },
  sonar_radar: {
    title: 'Cách chơi · Bàn Radar Tam Giác Đạc 6×6',
    goal: 'Xác định chính xác 1 ô duy nhất trên lưới 6×6 (cột A→F, hàng 1→6) nơi Hộp Đen đang nằm.',
    controls: [
      'Nhấp vào bất kỳ ô nào trên lưới để thả đầu dò kiểm tra khoảng cách tới Hộp Đen.',
      'Khi thấy ô có khoảng cách = 0 (hoặc chắc chắn tọa độ), ô đó sẽ tự khóa mục tiêu!',
    ],
    rules: [
      'Khoảng cách trên radar tính theo số bước đi ngang + dọc (khoảng cách Manhattan: |Δcột| + |Δhàng|).',
      'Ba Phao Sonar A1, F1, A6 hiển thị sẵn khoảng cách từ 3 góc tới Hộp Đen.',
    ],
    tip: 'Thả thử 1 đầu dò ở giữa bảng (như C3 hoặc D4) để thu hẹp ngay phạm vi tìm kiếm chỉ trong vài cú nhấp!',
  },
  pressure_matrix: {
    title: 'Cách chơi · Bảng Điều Áp Tổng Hàng-Cột 3×3',
    goal: 'Bật hoặc tắt các van mang số trên bảng 3×3 sao cho tổng số của mỗi hàng ngang và mỗi cột dọc đều khớp đúng đồng hồ đích.',
    controls: [
      'Nhấp vào từng ô van số để BẬT (sáng ngọc lam, tính vào tổng) hoặc TẮT (tối, không tính vào tổng).',
    ],
    rules: [
      'Số màu vàng ở cuối mỗi hàng là tổng mục tiêu của hàng đó; số ở dưới mỗi cột là tổng mục tiêu của cột đó.',
      'Khi cả 3 hàng và cả 3 cột cùng chuyển xanh khớp số đích, hệ thống tự động mở cửa!',
    ],
    tip: 'Tìm hàng hoặc cột có mục tiêu lớn nhất hoặc nhỏ nhất trước — thường chỉ có duy nhất 1 tổ hợp số cộng lại bằng đúng mục tiêu đó.',
  },
  fleet_tactics: {
    title: 'Cách chơi · Sa Bàn Chiến Thuật 5 Chiến Hạm',
    goal: 'Đặt đủ 5 chiến hạm lên sa bàn 5×5 sao cho không có 2 chiến hạm nào cùng hàng ngang, cùng cột dọc hoặc cùng đường chéo.',
    controls: [
      'Nhấp vào ô trống để đặt chiến hạm; nhấp lại vào chiến hạm đã đặt để gỡ ra.',
      'Chiến hạm chỉ huy đầu tiên ở Hàng 1 đã được neo cố định (không thể gỡ).',
    ],
    rules: [
      'Mỗi hàng chỉ có đúng 1 tàu và mỗi cột chỉ có đúng 1 tàu.',
      'Nếu 2 tàu cắt đường đạn nhau (cùng hàng, cột hoặc chéo), các ô xung đột sẽ báo đỏ ngay lập tức.',
    ],
    tip: 'Đặt từng tàu từ Hàng 2 xuống Hàng 5, luôn tránh các ô nằm thẳng hàng và chéo 45° với những tàu đã đặt phía trên.',
  },
  memory_pulse: {
    title: 'Cách chơi · Bảng Cộng Hưởng Xung Ghi Nhớ',
    goal: 'Quan sát thứ tự đèn màu nháy sáng và bấm lặp lại chính xác qua 3 đợt tăng dần (4 nhịp → 5 nhịp → 6 nhịp).',
    controls: [
      'Nhấn "Phát đợt xung" để xem và nghe chuỗi đèn sáng.',
      'Khi chuỗi kết thúc, nhấn lại đúng thứ tự các nút màu (1→4).',
    ],
    rules: [
      'Nếu bấm sai một nhịp, bạn có thể nhấn "Phát lại đợt này" để xem lại chuỗi đó mà không mất tiến độ các đợt đã qua.',
      'Hoàn thành trọn 3 đợt liên tiếp để nạp đầy lõi tụ điện.',
    ],
    tip: 'Đọc nhẩm các số 1-2-3-4 (hoặc màu Vàng-Lam-Đỏ-Tím) theo nhịp đèn nháy giúp ghi nhớ cực nhanh!',
  },
  hanoi_tower: {
    title: 'Cách chơi · Cơ Cấu Tháp Hà Nội 4 Đĩa Đồng',
    goal: 'Di chuyển toàn bộ chồng 4 đĩa đồng từ Trục A sang đúng trục đích yêu cầu (Trục B hoặc Trục C).',
    controls: [
      'Nhấp vào một trục để nhấc đĩa nằm trên cùng, sau đó nhấp vào trục khác để đặt đĩa xuống.',
      'Nhấn "Xếp lại từ đầu" nếu muốn bắt đầu lại.',
    ],
    rules: [
      'Mỗi bước chỉ được di chuyển 1 đĩa trên cùng của một trục.',
      'Tuyệt đối KHÔNG được đặt đĩa lớn hơn lên trên đĩa nhỏ hơn.',
    ],
    tip: 'Chia nhỏ bài toán: trước hết gom 3 đĩa nhỏ nhất (1, 2, 3) sang trục trung gian để giải phóng Đĩa 4 (lớn nhất) đưa thẳng về trục đích!',
  },
  mastermind_gem: {
    title: 'Cách chơi · Ổ Khóa Suy Luận Tứ Sắc (Mastermind)',
    goal: 'Tìm đúng mật mã gồm 4 viên ngọc KHÁC MÀU NHAU trong các lượt thử dựa trên phản hồi chấm gợi ý.',
    controls: [
      'Nhấn chọn 4 màu ngọc cho hàng dự đoán hiện tại rồi nhấn "Thử mật mã".',
      'Nhấn vào ô ngọc vừa chọn để đổi màu khác trước khi bấm thử.',
    ],
    rules: [
      'Cả 4 viên ngọc trong đáp án đều có màu khác nhau hoàn toàn (không lặp màu).',
      'Chấm XANH NGỌC: số viên ĐÚNG MÀU và ĐÚNG VỊ TRÍ. Chấm VÀNG: số viên CÓ MÀU ĐÓ nhưng đang đặt SAI VỊ TRÍ.',
    ],
    tip: 'Hãy đọc Hồ Sơ Dấu Vết trong phòng trước để biết chắc chắn màu của viên ngọc #1, giảm cực mạnh số trường hợp cần thử!',
  },
  deduction: {
    title: 'Cách chơi · Đài Điện Báo Phá Án Đại Kết Cục',
    goal: 'Trả lời chính xác toàn bộ 6 câu hỏi tổng kết vụ án dựa trên những bằng chứng đã thu thập dọc hành trình.',
    controls: [
      'Chọn 1 đáp án đúng cho mỗi câu từ 1 đến 6, sau đó nhấn "Gửi điện báo phá án".',
    ],
    rules: [
      'Bạn có thể đóng bảng điện báo và mở Sổ tay (phím N) bất cứ lúc nào để kiểm tra lại các chi tiết (như số hiệu bão, tọa độ Hộp Đen...).',
      'Trả lời đúng cả 6/6 câu sẽ mở ra Kết Cục Chân Thật trọn vẹn!',
    ],
    tip: 'Nếu quên tọa độ Hộp Đen hay tên tàu đồng phạm, chỉ cần mở Sổ tay để đối chiếu lại các manh mối đã ghi chép.',
  },
};

/* ==================== PUZZLE GUIDES FOR FLOORS 21–50 (10 NEW ENGINES) ==================== */

export const MEGA_PUZZLE_GUIDES: Record<MegaPuzzleKind, PuzzleGuide> = {
  nonogram: {
    title: 'Cách chơi · Khắc Đá Tranh Số (Nonogram)',
    goal: 'Bật sáng các ô đá trên lưới sao cho độ dài từng cụm ô sáng liên tiếp khớp đúng các con số ghi ở đầu mỗi hàng và đầu mỗi cột.',
    controls: [
      'Chọn công cụ "■ Khắc sáng" để bấm bật/tắt ô sáng; chọn "✕ Đánh dấu trống" (hoặc nhấp chuột phải) để đánh dấu các ô chắc chắn không sáng.',
      'Con số đầu hàng/cột sẽ tự chuyển sang màu ngọc lam khi hàng/cột đó khớp chuẩn.',
    ],
    rules: [
      'Ví dụ: số "3" nghĩa là có đúng 3 ô sáng liền nhau. Số "2 1" nghĩa là có cụm 2 ô sáng, cách ÍT NHẤT 1 ô trống rồi đến 1 ô sáng.',
      'Không cần để ý màu dấu ✕ — hệ thống chỉ cần toàn bộ các ô sáng khớp mọi con số hàng và cột là thắng!',
    ],
    tip: 'Bắt đầu từ hàng hoặc cột có con số lớn nhất (như 4 trên lưới 4×4, hoặc 3 1 trên lưới 5×5) vì chúng gần như xác định ngay vị trí các ô sáng.',
  },
  sudoku_mini: {
    title: 'Cách chơi · Ma Trận Số Sudoku (4×4 & 6×6)',
    goal: 'Điền kín các ô trống bằng các chữ số (1–4 hoặc 1–6) sao cho không có số nào bị lặp lại trong cùng hàng, cột hay khung đậm.',
    controls: [
      'Nhấp chọn một ô trống trên bảng, sau đó bấm số tương ứng trên bàn phím số bên dưới (hoặc "Xóa ô" để bỏ số vừa điền).',
    ],
    rules: [
      'Các ô chữ màu vàng là số gốc cố định, không thể thay đổi.',
      'Mỗi hàng ngang, mỗi cột dọc và mỗi khung viền vàng (2×2 hoặc 2×3) phải chứa đủ mỗi số đúng 1 lần.',
      'Nếu đặt trùng số vi phạm luật, các ô xung đột sẽ báo đỏ ngay để bạn điều chỉnh.',
    ],
    tip: 'Tìm hàng, cột hoặc khung đã có nhiều số nhất (chỉ còn thiếu 1–2 ô) để điền chắc chắn trước rồi suy lan ra các ô còn lại.',
  },
  binary_gates: {
    title: 'Cách chơi · Mạch Cổng Logic Nhị Phân',
    goal: 'Gạt các công tắc đầu vào (0 hoặc 1) ở cột bên trái sao cho tất cả Đèn Ngõ Ra ở cột bên phải đạt đúng giá trị Đích.',
    controls: [
      'Nhấp trực tiếp vào từng nút Công tắc (C1, C2, C3...) để chuyển qua lại giữa TẮT (0) và BẬT (1).',
    ],
    rules: [
      'AND = 1 khi CẢ HAI nhánh đều là 1 · OR = 1 khi ÍT NHẤT 1 nhánh là 1.',
      'XOR = 1 khi hai nhánh KHÁC NHAU (một 0, một 1) · NAND = 0 CHỈ KHI cả hai nhánh là 1.',
      'Ký hiệu ¬ đứng trước đầu vào (ví dụ ¬C1) nghĩa là đảo ngược tín hiệu đó (0 thành 1, 1 thành 0) trước khi vào cổng.',
    ],
    tip: 'Mỗi cổng đều hiển thị kết quả tức thì (→ 0 hoặc → 1). Hãy thử chỉnh từng công tắc một và quan sát đèn nào đổi trạng thái!',
  },
  knight_tour: {
    title: 'Cách chơi · Bước Nhảy Hải Mã (Chữ L)',
    goal: 'Điều khiển quân Hải Mã (♞) nhảy thu thập đủ toàn bộ các Phao Sao Vàng (★) trên bàn cờ trong số bước cho phép.',
    controls: [
      'Các ô hợp lệ có thể nhảy tới sẽ tự động sáng viền vàng — chỉ cần nhấp vào ô sáng để Hải Mã nhảy đến.',
      'Dùng nút "Lùi 1 bước" nếu lỡ nhảy nhầm, hoặc "Làm lại" để xuất phát lại từ đầu.',
    ],
    rules: [
      'Quân Hải Mã di chuyển đúng hình chữ L như quân Mã cờ vua: 2 ô theo một chiều và 1 ô theo chiều vuông góc.',
      'Hải Mã có thể nhảy BĂNG QUA các ô Đá Ngầm (▲), nhưng không thể đáp trực tiếp xuống ô có Đá Ngầm.',
    ],
    tip: 'Ưu tiên nhắm tới các Phao Sao nằm sát góc bàn cờ trước vì ô góc có ít đường nhảy vào/ra nhất!',
  },
  flow_connect: {
    title: 'Cách chơi · Nối Cặp Cáp Quang Không Cắt Nhau',
    goal: 'Vẽ đường nối liên tục cho mọi cặp đầu cực cùng màu (●) mà không để bất kỳ tuyến màu nào cắt chồng lên nhau.',
    controls: [
      'Chọn 1 màu cáp (ở thanh nút phía trên hoặc bấm thẳng vào đầu cực ● của màu đó).',
      'Nhấp lần lượt từng ô kề ngang/dọc để kéo dài dây cáp tới đầu cực cùng màu còn lại.',
      'Nhấp lại vào một ô cũ trên chính dây đang vẽ để thu ngắn lại và đổi hướng.',
    ],
    rules: [
      'Dây cáp chỉ đi ngang hoặc dọc (không đi chéo) và không được đè lên dây của màu khác.',
      'Không bắt buộc phải phủ kín toàn bộ các ô trống — chỉ cần cả 3/3 (hoặc 4/4) cặp màu nối thông là thắng!',
    ],
    tip: 'Nếu thấy hai tuyến chắn ngang nhau, hãy thử cho tuyến ở phía ngoài vòng hẳn sát mép bảng để nhường lối ở giữa.',
  },
  math_eq: {
    title: 'Cách chơi · Khóa Phương Trình Thẻ Số Đồng',
    goal: 'Đặt các thẻ số từ khay vào các ô trống (?) sao cho tất cả các phương trình đều cho kết quả đúng bằng số đích bên phải dấu =.',
    controls: [
      'Nhấn vào một thẻ số ở khay dưới để tự động đặt vào ô trống đầu tiên.',
      'Nhấn vào ô đã có số ở trên để gỡ thẻ đó trả lại khay.',
    ],
    rules: [
      'Mỗi thẻ số ở khay được sử dụng đúng 1 lần duy nhất.',
      'Thực hiện phép tính TRONG NGOẶC trước (nếu có ngoặc), và phép NHÂN (×) trước phép CỘNG/TRỪ (+ / −).',
    ],
    tip: 'Với phép nhân (hoặc biểu thức có dấu ngoặc nhân), hãy tìm xem số đích chia hết cho thẻ nào trong khay — bạn sẽ khoanh vùng cực nhanh!',
  },
  minesweeper: {
    title: 'Cách chơi · Rà Thủy Lôi Đáy Biển (Minesweeper)',
    goal: 'Mở toàn bộ các ô biển an toàn mà không bấm trúng bất kỳ quả thủy lôi nào đang ẩn giấu.',
    controls: [
      'Ở chế độ "Mở ô biển": nhấp chuột trái vào ô đóng để quét mở.',
      'Chuyển sang chế độ "Cắm cờ" (hoặc nhấp chuột phải) để cắm cờ vàng (⚑) đánh dấu các ô nghi có mìn.',
    ],
    rules: [
      'Một vùng an toàn đã được quét mở sẵn ngay khi bắt đầu để bạn có dữ kiện suy luận.',
      'Con số hiện trên mỗi ô đã mở cho biết có ĐÚNG BAO NHIÊU quả thủy lôi nằm trong tối đa 8 ô bao quanh nó (kể cả góc chéo).',
    ],
    tip: 'Nếu một ô ghi số 1 mà xung quanh nó chỉ còn đúng 1 ô chưa mở → ô đó 100% là thủy lôi, hãy cắm cờ ngay! Khi quanh một số đã đủ cờ, các ô kề còn lại đều an toàn.',
  },
  laser_grid: {
    title: 'Cách chơi · Bàn Quang Học & Lăng Kính 5×5',
    goal: 'Xoay góc các tấm gương bạc (/ hoặc \\) để phản xạ tia sáng né cột đá và chiếu trúng toàn bộ lõi pha lê đích (◈).',
    controls: [
      'Nhấp trực tiếp vào từng ô có tấm gương (/ hoặc \\) để xoay đảo chiều 90° ngay lập tức.',
    ],
    rules: [
      'Tia sáng xuất phát từ ô mũi tên vàng, đi thẳng cho tới khi chạm gương (phản xạ vuông góc 90°), chạm đá (bị chặn) hoặc trúng đích (◈).',
      'Ở tầng cao có Lăng Kính Tách Tia (✦): tia đi vào sẽ tự tách đôi sang 2 hướng vuông góc để chiếu trúng đồng thời 2 đích!',
    ],
    tip: 'Đừng xoay loạn tất cả gương cùng lúc — hãy lần theo tia sáng từ đầu phát vàng và chỉnh đúng từng tấm gương một theo thứ tự tia chạm tới.',
  },
  memory_pairs: {
    title: 'Cách chơi · Lật Thẻ Huy Hiệu Cổ Vật',
    goal: 'Lật tìm và ghép đôi toàn bộ các cặp huy hiệu hàng hải giống nhau trên bàn thẻ.',
    controls: [
      'Nhấp vào lần lượt 2 thẻ úp để mở xem biểu tượng bên dưới.',
    ],
    rules: [
      'Nếu 2 thẻ giống nhau, chúng sẽ sáng ngọc lam và giữ mở vĩnh viễn; nếu khác nhau, chúng tự úp lại sau nửa giây.',
      'Ở màn thử thách cao (Tầng 41), bạn có giới hạn số lượt lật — nếu hết lượt có thể bấm "Thử lại" ngay.',
    ],
    tip: 'Hãy lật khám phá gọn gàng từng hàng từ trên xuống dưới và ghi nhớ vị trí 2–3 biểu tượng nổi bật trước để ghép cực nhanh.',
  },
  cluster_rotate: {
    title: 'Cách chơi · Khóa 4 Cụm Xoay Thiên Thể 3×3',
    goal: 'Xoay các cụm 4 ô quanh 4 nút trục vàng để đưa toàn bộ 9 ô về đúng thứ tự chuẩn (1→9 hoặc 3 hàng màu Vàng – Lam – Đỏ).',
    controls: [
      'Nhấp vào 1 trong 4 nút tròn màu vàng nằm ở 4 giao điểm giữa các ô để xoay 4 ô bao quanh nút đó 90° theo chiều kim đồng hồ.',
      'Nhấn "Làm lại" để quay lại trạng thái ban đầu nếu lỡ xoay rối.',
    ],
    rules: [
      'Mỗi nút tròn vàng ảnh hưởng đồng thời 4 ô (Trên-Trái, Trên-Phải, Dưới-Phải, Dưới-Trái của nút đó).',
      'Bấm 4 lần liên tiếp vào cùng 1 nút trục sẽ đưa 4 ô đó quay nguyên về vị trí cũ (bấm 3 lần tương đương xoay ngược chiều kim đồng hồ 1 lần).',
    ],
    tip: 'Mọi đề đều được xáo trong 3–6 bước xoay. Hãy chú ý các số góc (1, 3, 7, 9) — mỗi số góc chỉ bị ảnh hưởng bởi đúng 1 trục vàng gần nó nhất!',
  },
};

/* ==================== FLOOR-LEVEL ROOM + PUZZLE GUIDES (ALL 50 FLOORS) ==================== */

const FLOOR_1_TO_20_GUIDES: Record<number, FloorHowToPlay> = {
  1: {
    floorTitle: 'Khoang Hầm Tàu · Tầng 1',
    roomSteps: [
      'Đi sát vào 2 thùng gỗ rồi đi tiếp về phía thùng để đẩy chúng đè lên 2 tấm công tắc vàng trên sàn (nhấn "Đặt lại thùng" nếu đẩy kẹt góc).',
      'Khi nguồn điện bật, kiểm tra Bàn Nhật Ký, Đồng Hồ và Radio Khẩn Cấp để tìm mật mã 4 số.',
      'Tiến tới Cửa Lên Tầng 2 ở góc trên phải để nhập mật mã.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.padlock,
  },
  2: {
    floorTitle: 'Khoang Máy Hơi Nước · Tầng 2',
    roomSteps: [
      'Bên trái có 3 Van Đỏ (A, B, C) điều khiển 3 vòi hơi nóng chặn cầu sắt: mỗi van sẽ đảo trạng thái bật/tắt của 2 hoặc 3 vòi cùng lúc.',
      'Vặn phối hợp các van đỏ cho đến khi cả 3 vòi hơi nóng cùng tắt để đi qua cầu sắt.',
      'Nghe Máy Ghi Âm bên phải và mở Tủ Bánh Răng Động Cơ để mở cửa lên Tầng 3.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.gears,
  },
  3: {
    floorTitle: 'Phòng Hải Đồ · Tầng 3',
    roomSteps: [
      'Đọc Bức Thư Cháy Dở ở góc trái để biết thứ tự thắp sáng 4 ngọn Đèn La Bàn (Bắc, Đông, Nam, Tây).',
      'Đi tới thắp đúng thứ tự 4 ngọn đèn quanh phòng để mở Hộp Mạch Cầu Chì.',
      'Giải mạch ống dây đồng 4×4 để mở Tủ Kính lấy Thấu Kính Xanh và lên Tầng 4.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.circuit,
  },
  4: {
    floorTitle: 'Boong Quang Học · Tầng 4',
    roomSteps: [
      'Tiến tới Lăng Kính Fresnel giữa phòng trước để lắp Thấu Kính Xanh.',
      'Đi tới từng trong 4 Tấm Gương Đồng ở 4 góc phòng và tương tác (phím E hoặc nhấp vào gương) để xoay góc phản xạ (/ ↔ \\).',
      'Khi chùm sáng 3D chiếu vòng qua 4 gương đâm thẳng vào Lăng Kính trung tâm, cửa lên Tầng 5 sẽ mở!',
    ],
    puzzleGuide: {
      title: 'Cách chơi · Phản Xạ 4 Gương 3D',
      goal: 'Xoay đúng góc (/ hoặc \\) cho 4 tấm gương đồng trong phòng 3D để dẫn tia sáng xanh từ Đèn Nguồn vào trúng Lăng Kính trung tâm.',
      controls: [
        'Đi lại gần từng tấm gương (Gương 1 → 4) rồi nhấn phím E / Space hoặc nhấp thẳng vào nhãn gương để xoay góc.',
      ],
      rules: [
        'Tia sáng 3D cập nhật trực tiếp theo thời gian thực ngay khi bạn xoay bất kỳ tấm gương nào.',
        'Gương / phản xạ tia đi Phải thành Lên (và Xuống thành Trái); gương \\ phản xạ tia đi Phải thành Xuống (và Lên thành Trái).',
      ],
      tip: 'Đi theo thứ tự từ Gương 1 (góc trên phải, nơi tia từ Đèn Nguồn chiếu thẳng tới) → Gương 2 → Gương 3 → Gương 4!',
    },
  },
  5: {
    floorTitle: 'Kho Dự Trữ Cầu Nối · Tầng 5',
    roomSteps: [
      'Đẩy 3 thùng gỗ vòng qua các trụ thép lên đúng 3 tấm cân vàng ở hàng trên (dùng nút "Đặt lại thùng" ở thanh dưới nếu kẹt).',
      'Khi đủ áp lực, tiến tới Cân Quả Tạ Thủy Lực bên phải để giải câu đố cân bằng.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.scale,
  },
  6: {
    floorTitle: 'Phòng Vô Tuyến Ngầm · Tầng 6',
    roomSteps: [
      'Đọc Bảng Tần Số ở góc trái để biết thứ tự kích hoạt 4 Trụ Ăng-ten.',
      'Chạm vào 4 Trụ Ăng-ten theo đúng trình tự đã đọc để cấp tín hiệu cho Máy Dò Sóng giữa phòng.',
      'Giải bài dò sóng để chặn thu cuộc gọi mật và mở cửa lên Tầng 7.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.wave_tuner,
  },
  7: {
    floorTitle: 'Bệnh Xá & Phòng Hóa Chất · Tầng 7',
    roomSteps: [
      'Đọc Sổ Tay Y Tế ở góc trên trái để lấy thứ tự bật 3 Quạt Hút Khí và số ml dung dịch cần pha.',
      'Bật 3 Quạt Hút Khí đúng thứ tự để làm tan bức tường khí lưu huỳnh chắn ngang phòng.',
      'Sang bên phải mở Bàn Hóa Chất để đong chính xác dung dịch tẩy rỉ mở cửa lên Tầng 8.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.chemistry,
  },
  8: {
    floorTitle: 'Phòng Kế Toán & Két Sắt · Tầng 8',
    roomSteps: [
      'Gạt cả 2 Cầu Dao An Ninh A và B ở nửa bên trái phòng để tắt hàng rào tia đỏ.',
      'Đi qua mở Két Sắt Điện Từ bên phải và giải bảng Lights-Out 3×3.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.lights_out,
  },
  9: {
    floorTitle: 'Buồng Máy Đồng Hồ · Tầng 9',
    roomSteps: [
      'Đọc Bản Nhạc Chuông Báo Bão ở góc dưới trái để biết giai điệu thứ tự 5 quả Chuông Đồng.',
      'Gõ đúng thứ tự 5 quả Chuông Đồng quanh phòng để mở chốt Bia Đồng Thiên Văn ở giữa.',
      'Ghép hoàn chỉnh Bia Đồng Trượt 3×3 để mở cửa lên Tầng 10.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.sliding_plaque,
  },
  10: {
    floorTitle: 'Trạm Điện Báo Mật · Tầng 10',
    roomSteps: [
      'Bật cả 2 Ắc Quy Dự Phòng A và B bên trái phòng để ngắt tường hồ quang điện xanh lam.',
      'Đọc Bảng Tra Mã Morse rồi sang phải mở Máy Giải Mã Morse 1987.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.morse_decoder,
  },
  11: {
    floorTitle: 'Cầu Đá Cổ Sụp Lở · Tầng 11',
    roomSteps: [
      'Giữa phòng là cây cầu gồm 12 phiến đá (4 cột × 3 hàng) bắc qua vực sâu.',
      'Hãy đi bộ trực tiếp trên 12 phiến đá sao cho bước qua đủ 12/12 phiến trong MỘT NÉT LIỀN mà không bước lại ô nào đã sáng.',
      'Nếu đi vào ngõ cụt, chỉ cần bước về bờ trái hoặc bấm "Đặt lại sàn đá" ở thanh điều khiển phía dưới.',
    ],
    puzzleGuide: {
      title: 'Cách chơi · Cầu Đá Một Nét 3D (Hamiltonian)',
      goal: 'Bước qua đủ 12/12 phiến đá giữa vực đúng một lần mỗi phiến để khóa cứng cầu đá mở cửa lên Tầng 12.',
      controls: [
        'Dùng phím WASD / Mũi tên (hoặc nhấp từng ô kế tiếp) để di chuyển qua từng phiến đá.',
        'Bấm "Đặt lại sàn đá" ở thanh dưới nếu muốn thử lại lộ trình khác.',
      ],
      rules: [
        'Mỗi phiến đá khi bước lên sẽ phát sáng ngọc lam và khóa lại, không thể bước lên lần thứ 2.',
        'Bờ bên phải chỉ mở thông khi đạt đủ 12/12 phiến sáng.',
      ],
      tip: 'Hãy bước vào từ góc trên-trái hoặc dưới-trái rồi đi hình chữ S lên-xuống theo từng cột dọc để phủ trọn 12 ô gọn gàng!',
    },
  },
  12: {
    floorTitle: 'Xưởng Quang Phổ RGB · Tầng 12',
    roomSteps: [
      'Đi kiểm tra cả 3 trụ Kính Lọc Đỏ, Lục và Lam bên trái phòng để nạp dữ liệu bước sóng.',
      'Tiến sang Máy Pha Quang Phổ RGB bên phải để pha chuẩn 3 dải màu ánh sáng.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.rgb_prism,
  },
  13: {
    floorTitle: 'Phòng Mật Mã Hàng Hải · Tầng 13',
    roomSteps: [
      'Kiểm tra Sổ Dịch Chuyển Caesar và Bức Điện Tín Mã Hóa bên trái để lấy khóa dịch chuyển (+N) và chuỗi 4 chữ bị mã hóa.',
      'Mở Bệ Đĩa Mật Mã Caesar bên phải để xoay đĩa và giải mã từ khóa.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.caesar_wheel,
  },
  14: {
    floorTitle: 'Trạm Radar Định Vị · Tầng 14',
    roomSteps: [
      'Chạm vào cả 3 Phao Sonar (A1, F1, A6) quanh phòng để thu dữ liệu khoảng cách.',
      'Mở Bàn Radar Định Vị 6×6 giữa phòng để thả đầu dò định vị chính xác tọa độ Hộp Đen.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.sonar_radar,
  },
  15: {
    floorTitle: 'Khoang Điều Áp Thủy Tĩnh · Tầng 15',
    roomSteps: [
      'Xem Bản Vẽ Áp Suất bên trái để ghi nhận mục tiêu tổng bar các hàng và cột.',
      'Mở Bảng Điều Áp 3×3 bên phải để bật đúng tổ hợp van số.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.pressure_matrix,
  },
  16: {
    floorTitle: 'Phòng Tác Chiến Hải Quân · Tầng 16',
    roomSteps: [
      'Đọc Hồ Sơ Phong Tỏa bên trái rồi mở Sa Bàn Chiến Thuật 5×5 giữa phòng.',
      'Bố trí đủ 5 chiến hạm không cắt đường đạn nhau để mở cửa lên Tầng 17.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.fleet_tactics,
  },
  17: {
    floorTitle: 'Lò Cộng Hưởng Điện Từ · Tầng 17',
    roomSteps: [
      'Đóng cả 2 Cầu Dao Chống Sét ở góc dưới trái để cấp nguồn cho lò.',
      'Mở Bảng Cộng Hưởng Xung giữa 4 trụ tụ điện để vượt qua 3 đợt xung ghi nhớ.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.memory_pulse,
  },
  18: {
    floorTitle: 'Thư Viện Tháp Đồng · Tầng 18',
    roomSteps: [
      'Đọc Cuộn Giấy Cổ 1924 bên trái để biết trục đích cần chuyển đĩa tới.',
      'Mở Bệ Tháp Đĩa Đồng giữa phòng để giải Tháp Hà Nội 4 đĩa.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.hanoi_tower,
  },
  19: {
    floorTitle: 'Hành Lang Bão Áp Mái · Tầng 19',
    roomSteps: [
      'Đọc Hồ Sơ Dấu Vết Áp Mái bên trái để biết màu chắc chắn của viên ngọc vị trí #1.',
      'Mở Ổ Khóa Tứ Sắc Áp Mái bên phải và suy luận tìm đúng 4 viên ngọc khác màu.',
    ],
    puzzleGuide: MODAL_PUZZLE_GUIDES.mastermind_gem,
  },
  20: {
    floorTitle: 'Vòm Kính 3 Vòng Thiên Văn · Tầng 20',
    roomSteps: [
      'Quanh Siêu Lăng Kính trung tâm có 3 Bệ Thiên Văn 3D: Mặt Trời, Hải Lưu và Bắc Đẩu.',
      'Mỗi lần kích hoạt 1 bệ sẽ xoay đồng thời 2 vòng thiên văn theo bội 90°.',
      'Hãy xoay sao cho cả 3 Vòng Thiên Văn 3D cùng về góc 0° để khai phóng cột sáng mở Thang Máy Lên Tầng 21!',
    ],
    puzzleGuide: {
      title: 'Cách chơi · 3 Vòng Thiên Văn 3D',
      goal: 'Đưa góc lệch của cả 3 Vòng Thiên Văn đồng tâm (Vòng 1, Vòng 2, Vòng 3) về đúng 0°.',
      controls: [
        'Đi lại gần từng Bệ Thiên Văn (Mặt Trời, Hải Lưu, Bắc Đẩu) và nhấn E / Space hoặc nhấp trực tiếp để xoay.',
        'Nếu lỡ xoay rối, nhấn "Đặt lại 3 vòng" ở thanh điều khiển dưới.',
      ],
      rules: [
        'Bệ Mặt Trời xoay Vòng 1 (+90°) và Vòng 2 (+90°).',
        'Bệ Hải Lưu xoay Vòng 2 (+90°) và Vòng 3 (+90°).',
        'Bệ Bắc Đẩu xoay Vòng 1 (+90°) và Vòng 3 (+180°). Thứ tự nhấn các bệ không quan trọng!',
      ],
      tip: 'Quan sát nhãn nổi phía trên Siêu Lăng Kính để xem góc hiện tại của cả 3 vòng. Mỗi bệ bấm tối đa 3 lần (4 lần sẽ quay về như cũ).',
    },
  },
};

export function getPuzzleGuideForModal(
  modal: PuzzleModalType,
  chapterId: number
): PuzzleGuide | null {
  if (!modal) return null;
  if (modal === 'mega_puzzle') {
    const spec = MEGA_FLOOR_BY_ID[chapterId];
    return spec ? MEGA_PUZZLE_GUIDES[spec.puzzleKind] : null;
  }
  return MODAL_PUZZLE_GUIDES[modal] ?? null;
}

export function getFloorHowToPlay(chapterId: number): FloorHowToPlay {
  if (FLOOR_1_TO_20_GUIDES[chapterId]) {
    return FLOOR_1_TO_20_GUIDES[chapterId];
  }
  const spec = MEGA_FLOOR_BY_ID[chapterId];
  if (!spec) {
    return FLOOR_1_TO_20_GUIDES[1];
  }

  const roomSteps: string[] = [
    ...getMegaSideQuestHowToSteps(spec.id),
    `Kiểm tra ${spec.scrollLabel} góc trên trái để lưu manh mối & quy tắc vào Sổ tay.`,
    `Tiến tới ${spec.consoleLabel} ở giữa phòng để giải trò đố chính của Tầng ${spec.id}.`,
    spec.isGrandFinale
      ? 'Sau khi mở Khóa Thiên Cực, tới Đài Điện Báo Đại Kết Cục góc trên phải để gửi 6 kết luận phá án!'
      : `Khi hoàn thành, bước qua ${spec.doorLabel} ở góc trên phải để lên Tầng ${spec.id + 1}!`,
  ];

  return {
    floorTitle: spec.title,
    roomSteps,
    puzzleGuide: MEGA_PUZZLE_GUIDES[spec.puzzleKind],
  };
}
