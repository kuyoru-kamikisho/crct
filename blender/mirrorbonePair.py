
import bpy

def swap_and_mirror_selected_bones():

    obj = bpy.context.object

    if not obj or obj.type != 'ARMATURE' or obj.mode != 'POSE':
        print("请在姿态模式下选择 Armature！")
        return

    selected = bpy.context.selected_pose_bones

    if not selected or len(selected) != 2:
        print("请恰好选中两根骨骼！")
        return

    bone_a, bone_b = selected

    # 确保读取的是原始数值，先全部保存
    data_a = {
        "location": bone_a.location.copy(),
        "rotation_euler": bone_a.rotation_euler.copy(),
        "rotation_quaternion": bone_a.rotation_quaternion.copy(),
        "rotation_axis_angle": bone_a.rotation_axis_angle[:],
        "rotation_mode": bone_a.rotation_mode,
    }

    data_b = {
        "location": bone_b.location.copy(),
        "rotation_euler": bone_b.rotation_euler.copy(),
        "rotation_quaternion": bone_b.rotation_quaternion.copy(),
        "rotation_axis_angle": bone_b.rotation_axis_angle[:],
        "rotation_mode": bone_b.rotation_mode,
    }

    # ==================================================
    # 第一步：交换位置和旋转模式
    # ==================================================

    bone_a.rotation_mode = data_b["rotation_mode"]
    bone_b.rotation_mode = data_a["rotation_mode"]

    bone_a.location = data_b["location"]
    bone_b.location = data_a["location"]

    # ==================================================
    # 第二步：交换对应的旋转数值
    # ==================================================

    if bone_a.rotation_mode == 'QUATERNION':
        bone_a.rotation_quaternion = data_b["rotation_quaternion"]
    elif bone_a.rotation_mode == 'AXIS_ANGLE':
        bone_a.rotation_axis_angle = data_b["rotation_axis_angle"]
    else:
        bone_a.rotation_euler = data_b["rotation_euler"]

    if bone_b.rotation_mode == 'QUATERNION':
        bone_b.rotation_quaternion = data_a["rotation_quaternion"]
    elif bone_b.rotation_mode == 'AXIS_ANGLE':
        bone_b.rotation_axis_angle = data_a["rotation_axis_angle"]
    else:
        bone_b.rotation_euler = data_a["rotation_euler"]

    # ==================================================
    # 第三步：对各自的新数值进行 X 镜像
    # ==================================================

    # 位置 X 取反
    bone_a.location.x *= -1
    bone_b.location.x *= -1

    # Euler 旋转镜像
    # 采用 X 轴反射的欧拉角符号变换
    def mirror_rotation(pb):

        if pb.rotation_mode == 'QUATERNION':
            q = pb.rotation_quaternion.copy()
            pb.rotation_quaternion = (q.w, q.x, -q.y, -q.z)

        elif pb.rotation_mode == 'AXIS_ANGLE':
            angle, x, y, z = pb.rotation_axis_angle
            pb.rotation_axis_angle = (angle, x, -y, -z)

        else:
            pb.rotation_euler.x *= 1
            pb.rotation_euler.y *= -1
            pb.rotation_euler.z *= -1

    mirror_rotation(bone_a)
    mirror_rotation(bone_b)

    bpy.context.view_layer.update()

    print("========== 交换并镜像完成 ==========")
    print(f"{bone_a.name} <--> {bone_b.name}")
    print("已交换位置和旋转，并完成 X 轴镜像。")


swap_and_mirror_selected_bones()
