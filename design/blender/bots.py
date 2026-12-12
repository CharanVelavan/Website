"""DeskBots at work: four lite DeskBots posed at their chores, baked with the room.

  Blender -b lab.blend -P bots.py          adds (or rebuilds) them and saves lab.blend

Each bot is an empty bt<N> under the empty 'bots'. They only cast light and shadow in the bake (a CAD-dense bot
does not fit an atlas); lab.json carries each pose (bt<N>'s scale, head and arm angles) and the page draws the same
lite model there, live. Their chores are in v7/hub.js.
"""
import os, math
import bpy
from mathutils import Vector, Matrix

D = bpy.data
HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.path.join(HERE, '..', 'prototype', 'models', 'deskbot', 'deskbot-lite.glb')
TABLE, FLOOR = 0.7, 1.1   # table bots are smaller than the real 0.25 m bot, floor bots a little bigger
# id: (position, facing yaw in degrees (0 = +x), scale, head yaw, arm lift (left, right) in degrees)
STATIONS = {
    'bt1': ((-1.30, 2.24, 0.9), 62, TABLE, -25, (10, 38)),    # fixing a loose lead at the power rail
    'bt2': ((2.84, 1.60, 0.9), 58, TABLE, -15, (22, 22)),     # soldering at the solder station
    'bt3': ((2.52, 1.42, 0.0), 0, FLOOR, 20, (30, 5)),        # sorting parts into the box under the right bench
    'bt4': ((-1.72, 1.52, 0.0), 75, FLOOR, -30, (18, 18)),    # coiling cables by the box under the back bench
}


def clear():
    root = D.objects.get('bots')
    if not root:
        return
    for o in [root, *root.children_recursive]:
        D.objects.remove(o, do_unlink=True)


def link(o, col):
    for c in o.users_collection:
        c.objects.unlink(o)
    col.objects.link(o)


def unit(name, holder, parent, col):
    """An empty at holder's pivot that carries holder (and its children) so bake.py keeps them apart."""
    e = D.objects.new(name, None)
    col.objects.link(e)
    e.parent = parent
    e.matrix_world = Matrix.Translation(holder.matrix_world.translation) @ parent.matrix_world.to_3x3().normalized().to_4x4()
    mw = holder.matrix_world.copy()
    holder.parent = e
    holder.matrix_world = mw
    return e


def cable(name, pts, col, parent, radius=0.004, colour=(0.05, 0.05, 0.05)):
    cu = D.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ma = D.materials.get(name + '_mat') or D.materials.new(name + '_mat')
    ma.use_nodes = True
    bsdf = ma.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*colour, 1)
    bsdf.inputs['Roughness'].default_value = 0.45
    cu.materials.append(ma)
    o = D.objects.new(name, cu)
    col.objects.link(o)
    o.parent = parent
    return o


def coil(name, at, col, parent):
    """A loose coil of black lead on the floor."""
    pts = []
    for i in range(40):
        a = i / 40 * 3 * math.tau
        r = 0.055 + 0.004 * math.sin(a * 2.3)
        pts.append(Vector((at[0] + r * math.cos(a), at[1] + r * math.sin(a), at[2] + 0.006 + 0.0035 * i / 40 * 3)))
    pts.append(Vector((at[0] + 0.12, at[1] + 0.05, at[2] + 0.005)))
    return cable(name, pts, col, parent)


def build():
    clear()
    col = D.collections.get('furniture') or bpy.context.scene.collection
    root = D.objects.new('bots', None)
    col.objects.link(root)
    for bid, (pos, yaw, scale, head, (lift_l, lift_r)) in STATIONS.items():
        before = set(D.objects)
        bpy.ops.import_scene.gltf(filepath=MODEL)
        new = [o for o in D.objects if o not in before]
        top = next(o for o in new if o.name.startswith('db_root'))
        bot = D.objects.new(bid, None)
        col.objects.link(bot)
        bot.parent = root
        bot['scale'], bot['head'], bot['lift_l'], bot['lift_r'] = scale, head, lift_l, lift_r
        bot.matrix_world = Matrix.LocRotScale(Vector(pos), Matrix.Rotation(math.radians(yaw), 3, 'Z').to_quaternion(), Vector((scale,) * 3))
        for o in new:
            link(o, col)
            o.name = bid + '_' + o.name.split('.')[0]
        top.parent = bot
        top.matrix_parent_inverse = Matrix.Identity(4)
        bpy.context.view_layer.update()
        h = unit(bid + '_head', D.objects[bid + '_db_neck_pan'], bot, col)
        al = unit(bid + '_arm_l', D.objects[bid + '_db_arm_l'], bot, col)
        ar = unit(bid + '_arm_r', D.objects[bid + '_db_arm_r'], bot, col)
        bpy.context.view_layer.update()
        h.rotation_euler.z += math.radians(head)
        # a negative turn about the shoulder's y lifts the arm, which points along +x
        al.rotation_euler.y -= math.radians(lift_l)
        ar.rotation_euler.y -= math.radians(lift_r)
    bpy.context.view_layer.update()
    cable('bt1_lead', [Vector(p) for p in ((-1.05, 2.53, 0.935), (-1.10, 2.44, 0.905), (-1.20, 2.33, 0.902), (-1.235, 2.30, 0.95))],
          col, root, 0.0035, (0.6, 0.06, 0.05))
    coil('bt4_coil', (-1.52, 1.68, 0.0), col, root)
    return root


if __name__ == '__main__':
    build()
    bpy.ops.wm.save_mainfile(compress=True)
    print('BOTS saved', [o.name for o in D.objects['bots'].children])
