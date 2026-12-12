"""The lab at night: moonlight in the window, the room's own lamps, screens and LEDs carry the light.

Applied in memory to lab.blend (the file is not saved). A still for review:
  Blender -b lab.blend -P night.py -- render <camera> <out.png> [samples] [percent]
The night bake (lab-night.glb) runs bake.py after this script: Blender -b lab.blend -P night.py -P bake.py -- ...
"""
import sys
import bpy

D = bpy.data
# energy factor and, where the colour changes, the new colour
LIGHTS = {
    'window_light': (0.07, (0.42, 0.52, 1.0)),   # moonlight, cool and dim
    'ceiling_fill': (0.05, None),
    'key': (0.0, None),
    'rim': (0.15, (0.45, 0.55, 1.0)),
}
LAMP_UP = 1.7     # desk lamps, pendants, the shelf light, accents and small glows
EMIT_UP = {'pendant_inner': 3.0, 'lamp_shade': 3.0, 'bulb': 1.3, 'city_win': 2.5}
SCREENS_UP = 1.3  # scr_* monitors and LED materials
DUSK = 0.3        # the sky behind the window


def apply():
    for o in D.objects:
        if o.type != 'LIGHT':
            continue
        f, col = LIGHTS.get(o.name, (LAMP_UP, None))
        o.data.energy *= f
        if col:
            o.data.color = col
        o.hide_render = o.data.energy <= 0
    for m in D.materials:
        if not m.use_nodes:
            continue
        for n in m.node_tree.nodes:
            if n.type == 'EMISSION' and m.name == 'dusk':
                n.inputs['Strength'].default_value *= DUSK
            if n.type == 'VALTORGB' and m.name == 'dusk':
                # the dusk gradient becomes a deep navy night, a little lighter at the horizon
                for el in n.color_ramp.elements:
                    c = el.color
                    el.color = (c[0] * 0.12 + 0.010, c[1] * 0.12 + 0.016, c[2] * 0.15 + 0.045, 1)
            s = n.inputs.get('Emission Strength') if n.type == 'BSDF_PRINCIPLED' else None
            if s is None or s.default_value <= 0:
                continue
            if m.name in EMIT_UP:
                s.default_value *= EMIT_UP[m.name]
            elif m.name.startswith(('scr_', 'led_')):
                s.default_value *= SCREENS_UP
    w = bpy.context.scene.world
    if w and w.node_tree and w.node_tree.nodes.get('Background'):
        w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6


apply()
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if argv[:1] == ['render']:
    sys.argv = sys.argv[:sys.argv.index('--') + 1] + argv[1:]
    exec(open(bpy.path.abspath('//render.py')).read())
