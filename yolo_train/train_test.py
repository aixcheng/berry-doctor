import os
import shutil
from sklearn.model_selection import train_test_split

# 原始图像数据文件夹
original_folders = [
    r"C:\Users\1fun\Downloads\archive\grape\Grape_Black_rot",
    r"C:\Users\1fun\Downloads\archive\grape\Grape_Esca_(Black_Measles)",
    r"C:\Users\1fun\Downloads\archive\grape\Grape_Leaf_blight_(Isariopsis_Leaf_Spot)",
    r"C:\Users\1fun\Downloads\archive\grape\Grape_healthy"
]

# 创建目标文件夹结构
for split in ['train', 'val', 'test']:
    os.makedirs(f"grape_disease/images/{split}", exist_ok=True)
    os.makedirs(f"grape_disease/labels/{split}", exist_ok=True)

# 类别映射
class_mapping = {
    "Grape_Black_rot": 0,
    "Grape_Esca_(Black_Measles)": 1,
    "Grape_Leaf_blight_(Isariopsis_Leaf_Spot)": 2,
    "Grape_healthy": 3
}

# 遍历每个类别文件夹
for folder_path in original_folders:
    print(f"\n处理文件夹: {folder_path}")
    if not os.path.exists(folder_path):
        print(f"错误: 文件夹不存在 - {folder_path}")
        continue

    # 读取图像文件
    all_files = os.listdir(folder_path)
    image_files = [f for f in all_files if f.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp', '.jfif'))]
    print(f"找到 {len(image_files)} 张图片")

    if len(image_files) < 2:
        print(f"跳过 {folder_path} - 图片不足2张")
        continue

    # 数据集划分（70%训练，20%验证，10%测试）
    train_files, test_files = train_test_split(image_files, test_size=0.1, random_state=42)
    train_files, val_files = train_test_split(train_files, test_size=0.222, random_state=42)

    def process_split(file_list, split_name):
        for file in file_list:
            try:
                # 复制图片
                shutil.copy(
                    os.path.join(folder_path, file),
                    os.path.join(f"grape_disease/images/{split_name}", file)
                )

                # 写标签
                label_file = os.path.join(f"grape_disease/labels/{split_name}", os.path.splitext(file)[0] + ".txt")
                class_id = class_mapping[os.path.basename(folder_path)]
                with open(label_file, "w") as f:
                    f.write(f"{class_id} 0.5 0.5 1.0 1.0")  # YOLO格式：class_id x_center y_center width height（均为相对值）
            except Exception as e:
                print(f"[{split_name}]处理文件 {file} 出错: {e}")

    # 分别处理train/val/test
    process_split(train_files, "train")
    process_split(val_files, "val")
    process_split(test_files, "test")

print("\n✅ 数据集准备完成！")