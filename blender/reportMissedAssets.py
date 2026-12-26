import bpy
import os

def find_missing_textures():
    print("正在检测...")
    missing_list = []
    image_to_materials = {}

    # 遍历所有图片数据块
    for img in bpy.data.images:
        # 打包内嵌贴图跳过
        if img.packed_file is not None:
            continue
        abs_path = bpy.path.abspath(img.filepath)
        if os.path.exists(abs_path):
            continue

        raw_path = img.filepath
        image_to_materials[raw_path] = set()

        # 查找哪些材质节点引用了这张图
        for mat in bpy.data.materials:
            if not mat.use_nodes:
                continue
            for node in mat.node_tree.nodes:
                if node.type == 'TEX_IMAGE' and node.image == img:
                    image_to_materials[raw_path].add(mat.name)

    # 材质 → 使用它的网格物体
    for img_path, mat_names in image_to_materials.items():
        mat_obj_map = {}
        for mat_name in mat_names:
            mat = bpy.data.materials.get(mat_name)
            if not mat:
                continue
            mesh_users = []
            for obj in bpy.data.objects:
                if obj.type != 'MESH':
                    continue
                for slot in obj.material_slots:
                    if slot.material == mat:
                        mesh_users.append(obj.name)
                        break
            mat_obj_map[mat_name] = mesh_users
        missing_list.append((img_path, mat_obj_map))

    # 打印报告
    print("=" * 90)
    print(f"【Blender 缺失贴图清单】总计 {len(missing_list)} 个丢失图片")
    print("=" * 90)
    for file_path, mat_obj_dict in missing_list:
        print(f"\n📄 缺失贴图：{file_path}")
        for mat_name, mesh_list in mat_obj_dict.items():
            if mesh_list:
                print(f"    ├─ 材质：{mat_name}")
                print(f"    └─ 使用网格：{', '.join(mesh_list)}")
            else:
                print(f"    ├─ 材质：{mat_name}")
                print(f"    └─ 使用网格：【无物体，孤立材质】")
    print("\n" + "=" * 90)

    # 可选：把结果写入文本块保存在blend里
    report_text = bpy.data.texts.new("缺失贴图报告")
    report_text.write("【缺失贴图报告】\n")
    for file_path, mat_obj_dict in missing_list:
        report_text.write(f"\n贴图: {file_path}\n")
        for mat_name, mesh_list in mat_obj_dict.items():
            report_text.write(f"  材质: {mat_name} | 网格: {mesh_list}\n")
    print("✅ 报告同时生成到文本块：缺失贴图报告")
    return missing_list

find_missing_textures()
