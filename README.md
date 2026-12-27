# Học Kanji mỗi ngày

App học kiểu Duolingo cho một bé tiểu học. Khóa đầu tiên: Kanken cấp 7 (漢検7級), 202 chữ, 67 bài, mỗi ngày 3 chữ. App chạy trên iPad và iPhone, dữ liệu nằm trên máy của bé.

## Mở app

    npm start

Lệnh này in ra địa chỉ để mở trên iPad hoặc iPhone cùng Wi-Fi. Không cần cài thêm gói nào, chỉ cần Node 20.11 trở lên.

Mở bằng `localhost` thì app luôn tải bản mới nhất và không lưu offline.

Muốn học không cần mạng và có icon riêng thì đưa thư mục `app/` lên một chỗ có HTTPS (GitHub Pages, Netlify, Cloudflare Pages...), mở bằng Safari, bấm Chia sẻ, chọn Thêm vào MH chính. Dữ liệu gắn với địa chỉ web: đổi địa chỉ thì vào Bố mẹ, Lưu bản sao, rồi Khôi phục ở địa chỉ mới.

## Luật học

- Một bài: xem chữ và thứ tự nét, viết theo mẫu, tự viết, chọn từ vựng điền vào câu, bài đọc, quiz. Câu sai quay lại ở cuối.
- Mỗi ngày: ôn tối đa 15 chữ đến hạn và 1 bài mới. Đó là mục tiêu tối thiểu, bé học thêm bao nhiêu bài trong ngày cũng được. Lỡ ngày thì mỗi ngày sau thêm tối đa 1 bài bù.
- Nhảy cóc: quiz về các bài muốn bỏ qua, đúng từ 80% là qua. Tối đa 5 bài một lần, mỗi mốc thử một lần một ngày. Chữ đã nhảy qua vẫn được ôn lại sau 7 ngày. Nhảy cóc không thay cho bài mới của ngày hôm đó.
- Ôn lại sau 1, 2, 4, 7, 14, 30, 60 ngày. Trả lời sai thì hôm sau gặp lại.
- Quiz không sai câu nào thì được một bạn Pokémon, cất vào tab Sưu tập (151 bạn). Mỗi bài, mỗi chương, mỗi mốc nhảy cóc thưởng một lần, ôn hằng ngày mỗi ngày một lần.
- Nhật ký ghi giờ bắt đầu, giờ kết thúc, thời gian học chữ, tập viết, đọc bài, quiz, số câu đúng, câu sai. Đồng hồ dừng khi tắt màn hình hoặc sau 2 phút không chạm.

## Thêm khóa học

Bố mẹ, Khóa học, Thêm khóa từ file. File mẫu ở `content/mau/`:

- `khoa-mau.csv`: cột bắt buộc là `bai, chu, nghia`; thêm được `chuong, doc, hanviet, tu, cau, dich`. Cột `tu` viết `từ=cách đọc=nghĩa`, cách nhau bằng dấu `;`. Muốn có câu điền từ thì viết thêm `=câu có dấu _=nghĩa của câu`.
- `toan-mau.json`: khóa chỉ có câu hỏi, dùng cho môn khác. Trong file JSON, `answer` là vị trí đáp án đúng, đếm từ 0.

Furigana viết trong ngoặc vuông, phần cần nhấn mạnh trong ngoặc nhọn: `{愛[あい]犬[けん]}と走[はし]る。` Chữ nào có trong Kanken 7 thì tự có phần tập viết.

## Sửa nội dung

Nội dung Kanken 7 ở `content/kanken7/*.txt`, mỗi chữ một dòng. Câu điền từ ở `content/kanken7/cau/`, dấu `_` là chỗ trống; các từ gần nghĩa không được đứng chung đáp án thì ghi trong `khong-chung.md`. Sửa xong chạy `npm run build` rồi `npm test`.

## Tiếng đọc

Tiếng đọc của khóa Kanken 7 thu sẵn trong `app/am/`, nên không phụ thuộc giọng đọc của iPad. Sửa câu xong mà chưa thu lại thì câu đó tạm dùng giọng của máy. Thu lại trên macOS: `pip install pyopenjtalk-plus numpy`, `npm run build`, `python scripts/tieng.py`, rồi `npm run build` lần nữa.

## Nguồn

Tiếng đọc: HTS Voice "Mei", Copyright (c) 2009-2013 Nagoya Institute of Technology, Department of Computer Science (MMDAgent Project Team), CC BY 3.0, tạo bằng Open JTalk.

Nét chữ: KanjiVG, Ulrich Apel, CC BY-SA 3.0. Font: Klee One, Nunito (SIL OFL 1.1). Icon: Phosphor (MIT).

Hình Pokémon thuộc bản quyền Nintendo, Creatures, GAME FREAK và The Pokémon Company, không nằm trong repo này. App chỉ tải hình từ kho PokéAPI về máy của bé khi bé được thưởng.
