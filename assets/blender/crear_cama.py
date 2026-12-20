# CleanPieces — Generador procedimental en Blender de la Cama Zona 01
# Dirección artística: TOY FACTORY PREMIUM — STYLIZED LOW POLY
# Ejecutar: blender --background --python assets/blender/crear_cama.py
# Salidas:  assets/blender/cama_z1.blend  y  assets/models/cama_z1.glb
#
# Coordenadas (glTF Y-up: Blender +X -> Three +X, Blender +Y -> Three -Z, Blender +Z -> Three +Y):
# - Centro en suelo: (0, 0, 0)
# - Cabecero en +Y (pared trasera -Z en Three.js)
# - Piecero en -Y (hacia el centro de la habitación +Z en Three.js)
# - Lado visible con cajones en +X
# - Huella exacta <= 2.22 m (X) x 3.08 m (Y) para encajar en el collider 2.25 x 3.16

import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BLEND_OUT = os.path.join(ROOT, "assets", "blender", "cama_z1.blend")
GLB_OUT = os.path.join(ROOT, "assets", "models", "cama_z1.glb")
os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
os.makedirs(os.path.dirname(GLB_OUT), exist_ok=True)

# ---------------------------------------------------------------------------
# 1. LIMPIAR ESCENA
# ---------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = bpy.data.collections.new("Cama_Z1")
scene.collection.children.link(col)


def link_obj(obj):
    col.objects.link(obj)
    return obj


def set_smooth(obj):
    mesh = obj.data
    if hasattr(mesh, "polygons"):
        for p in mesh.polygons:
            p.use_smooth = True


def add_bevel(obj, width=0.015, segments=2):
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(32)
    mod.use_clamp_overlap = True
    return mod


def apply_all_modifiers(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    for mod in list(obj.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception:
            pass
    obj.select_set(False)


# ---------------------------------------------------------------------------
# 2. MATERIALES PBR LIGEROS (100% COMPATIBLES CON glTF / Three.js)
# ---------------------------------------------------------------------------
def make_pbr_mat(name, color, roughness=0.5, metallic=0.0, coat=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    elif "Clearcoat" in bsdf.inputs:
        bsdf.inputs["Clearcoat"].default_value = coat
    return mat


def srgb_to_lin(hex_int):
    r = ((hex_int >> 16) & 255) / 255.0
    g = ((hex_int >> 8) & 255) / 255.0
    b = (hex_int & 255) / 255.0
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in (r, g, b))


MAT_WOOD_HONEY = make_pbr_mat("Wood_HoneyOak", srgb_to_lin(0xC6884E), roughness=0.46, coat=0.12)
MAT_WOOD_LIGHT = make_pbr_mat("Wood_LightOak", srgb_to_lin(0xDDA972), roughness=0.48, coat=0.1)
MAT_WOOD_DARK = make_pbr_mat("Wood_Walnut", srgb_to_lin(0x6E4122), roughness=0.5, coat=0.14)
MAT_BRASS = make_pbr_mat("Metal_Brass", srgb_to_lin(0xE0B44E), roughness=0.26, metallic=0.88)
MAT_MATTRESS = make_pbr_mat("Fabric_Mattress", srgb_to_lin(0xF8F2E6), roughness=0.9)
MAT_PIPING = make_pbr_mat("Fabric_Piping", srgb_to_lin(0xD8CCB6), roughness=0.85)
MAT_PILLOW = make_pbr_mat("Fabric_Pillow", srgb_to_lin(0xFDFBF7), roughness=0.88)
MAT_PILLOW_ACCENT = make_pbr_mat("Fabric_Mustard", srgb_to_lin(0xF2B922), roughness=0.84)
MAT_DUVET_BLUE = make_pbr_mat("Fabric_DuvetBlue", srgb_to_lin(0x2164CC), roughness=0.82)
MAT_DUVET_CUFF = make_pbr_mat("Fabric_DuvetLining", srgb_to_lin(0xDCEBFF), roughness=0.86)
MAT_THROW_TERRA = make_pbr_mat("Fabric_ThrowTerracotta", srgb_to_lin(0xD96532), roughness=0.92)


# ---------------------------------------------------------------------------
# 3. UTILIDADES DE MODELADO CON BMESH
# ---------------------------------------------------------------------------
def make_box(name, size, loc, mat, bevel=0.018, segs=2, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj(bpy.data.objects.new(name, mesh))
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    if bevel > 0:
        add_bevel(obj, bevel, segs)
    set_smooth(obj)
    return obj


def make_lathe(name, profile_rz, loc, mat, segs=20):
    """Crea una geometría torneada alrededor del eje Z a partir de puntos (radio, z)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        if r < 1e-4:
            v = bm.verts.new((0.0, 0.0, z))
            rings.append([v])
        else:
            ring = []
            for i in range(segs):
                a = (i / segs) * math.tau
                ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
            rings.append(ring)

    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        if len(r0) == 1 and len(r1) > 1:
            for i in range(segs):
                bm.faces.new((r0[0], r1[(i + 1) % segs], r1[i]))
        elif len(r1) == 1 and len(r0) > 1:
            for i in range(segs):
                bm.faces.new((r0[i], r0[(i + 1) % segs], r1[0]))
        elif len(r0) > 1 and len(r1) > 1:
            for i in range(segs):
                j = (i + 1) % segs
                bm.faces.new((r0[i], r0[j], r1[j], r1[i]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj(bpy.data.objects.new(name, mesh))
    obj.location = loc
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def make_arched_panel(name, width, base_z, side_h, arch_lift, thickness, loc_y, mat, segs=20):
    """Panel de madera con coronación suavemente arqueada (cabecero o piecero)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    hw = width / 2.0
    hy = thickness / 2.0

    # Construir frente (+hy) y trasera (-hy) en columnas para extrusión limpia y biselable
    front_bot, front_top = [], []
    back_bot, back_top = [], []
    for i in range(segs + 1):
        t = i / segs
        x = -hw + t * width
        # Arco suave sinusoidal
        arch = math.sin(t * math.pi) ** 1.25 * arch_lift
        z_top = base_z + side_h + arch
        front_bot.append(bm.verts.new((x, loc_y - hy, base_z)))
        front_top.append(bm.verts.new((x, loc_y - hy, z_top)))
        back_bot.append(bm.verts.new((x, loc_y + hy, base_z)))
        back_top.append(bm.verts.new((x, loc_y + hy, z_top)))

    for i in range(segs):
        bm.faces.new((front_bot[i], front_bot[i + 1], front_top[i + 1], front_top[i]))
        bm.faces.new((back_bot[i + 1], back_bot[i], back_top[i], back_top[i + 1]))
        bm.faces.new((front_top[i], front_top[i + 1], back_top[i + 1], back_top[i]))
        bm.faces.new((back_bot[i], back_bot[i + 1], front_bot[i + 1], front_bot[i]))

    bm.faces.new((back_bot[0], front_bot[0], front_top[0], back_top[0]))
    bm.faces.new((front_bot[-1], back_bot[-1], back_top[-1], front_top[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = link_obj(bpy.data.objects.new(name, mesh))
    obj.data.materials.append(mat)
    add_bevel(obj, 0.016, 2)
    set_smooth(obj)
    return obj


# ---------------------------------------------------------------------------
# 4. ESTRUCTURA PRINCIPAL DE LA CAMA (POSTES TORNEADOS, ARCO, CAJONES)
# ---------------------------------------------------------------------------
# Postes traseros altos (cabecero en +Y = +1.46) con perfil torneado
head_post_profile = [
    (0.0, 0.0), (0.042, 0.0), (0.048, 0.04), (0.064, 0.19),
    (0.072, 0.24), (0.072, 1.24), (0.082, 1.28), (0.062, 1.32),
    (0.052, 1.36), (0.076, 1.43), (0.078, 1.47), (0.062, 1.52),
    (0.032, 1.55), (0.0, 1.56),
]
# Postes delanteros (piecero en -Y = -1.46)
foot_post_profile = [
    (0.0, 0.0), (0.042, 0.0), (0.048, 0.04), (0.064, 0.19),
    (0.07, 0.24), (0.07, 0.72), (0.078, 0.76), (0.056, 0.8),
    (0.068, 0.86), (0.055, 0.91), (0.025, 0.94), (0.0, 0.95),
]

for sx in (-1.03, 1.03):
    make_lathe(f"HeadPost_{'L' if sx < 0 else 'R'}", head_post_profile, (sx, 1.46, 0.0), MAT_WOOD_DARK, segs=18)
    make_lathe(f"FootPost_{'L' if sx < 0 else 'R'}", foot_post_profile, (sx, -1.46, 0.0), MAT_WOOD_DARK, segs=18)
    # Anillo de latón decorativo bajo el remate de cada poste
    make_lathe(
        f"HeadBrassRing_{'L' if sx < 0 else 'R'}",
        [(0.054, 1.335), (0.068, 1.345), (0.068, 1.365), (0.054, 1.375)],
        (sx, 1.46, 0.0), MAT_BRASS, segs=18
    )
    make_lathe(
        f"FootBrassRing_{'L' if sx < 0 else 'R'}",
        [(0.054, 0.785), (0.066, 0.795), (0.066, 0.81), (0.054, 0.82)],
        (sx, -1.46, 0.0), MAT_BRASS, segs=18
    )

# Cabecero arqueado principal + marco interior rebajado + listones verticales
make_arched_panel("Headboard_Main", 2.0, 0.36, 0.88, 0.22, 0.095, 1.46, MAT_WOOD_HONEY, segs=22)
make_arched_panel("Headboard_Inset", 1.72, 0.5, 0.64, 0.16, 0.032, 1.41, MAT_WOOD_LIGHT, segs=18)
for i in range(7):
    x_slat = -0.72 + i * 0.24
    make_box(f"Head_Slat_{i}", (0.045, 0.035, 0.68), (x_slat, 1.40, 0.84), MAT_WOOD_HONEY, bevel=0.008, segs=1)

# Piecero arqueado estilizado + moldura
make_arched_panel("Footboard_Main", 2.0, 0.22, 0.44, 0.11, 0.085, -1.46, MAT_WOOD_HONEY, segs=18)
make_arched_panel("Footboard_Inset", 1.72, 0.3, 0.28, 0.075, 0.028, -1.495, MAT_WOOD_LIGHT, segs=14)

# Largueros laterales del bastidor + moldura inferior
for sx in (-1.02, 1.02):
    make_box(f"SideRail_{'L' if sx < 0 else 'R'}", (0.09, 2.86, 0.28), (sx, 0.0, 0.35), MAT_WOOD_HONEY, bevel=0.018)
    make_box(f"SideTrim_{'L' if sx < 0 else 'R'}", (0.11, 2.84, 0.05), (sx, 0.0, 0.22), MAT_WOOD_DARK, bevel=0.01)

# Plataforma de soporte interior (somier sólido oculto bajo colchón)
make_box("BedBase_Deck", (1.96, 2.82, 0.1), (0.0, 0.0, 0.41), MAT_WOOD_DARK, bevel=0.008, segs=1)

# Dos cajones de almacenaje bajo la cama en el lado visible (+X) con tiradores de latón
for idx, dy in enumerate((-0.68, 0.68)):
    make_box(f"Drawer_Front_{idx}", (0.06, 1.18, 0.22), (1.03, dy, 0.31), MAT_WOOD_LIGHT, bevel=0.014)
    make_box(f"Drawer_Frame_{idx}", (0.04, 1.04, 0.14), (1.055, dy, 0.31), MAT_WOOD_HONEY, bevel=0.008, segs=1)
    # Tirador de concha / barra estilizada de latón
    make_box(f"Drawer_Handle_{idx}", (0.045, 0.22, 0.036), (1.085, dy, 0.33), MAT_BRASS, bevel=0.012, segs=2)


# ---------------------------------------------------------------------------
# 5. COLCHÓN ESCULPIDO CON BORDES SUAVIZADOS Y RIBETE (PIPING)
# ---------------------------------------------------------------------------
def build_mattress():
    mesh = bpy.data.meshes.new("Mattress")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(1.94, 2.78, 0.28), verts=bm.verts)
    # Subdividir para dar suave bombeo orgánico en la cara superior
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=6, use_grid_fill=True)
    for v in bm.verts:
        nx = v.co.x / 0.97
        ny = v.co.y / 1.39
        nz = v.co.z / 0.14
        # Redondear esquinas y dar ligero abombado mullido arriba
        edge_pull = max(0.0, (abs(nx) ** 4 + abs(ny) ** 4) - 0.65)
        if nz > 0.2:
            crown = (1.0 - 0.35 * (nx * nx + ny * ny)) * 0.032
            v.co.z += crown - edge_pull * 0.025
        elif nz < -0.2:
            v.co.z += edge_pull * 0.015
    bm.to_mesh(mesh)
    bm.free()

    obj = link_obj(bpy.data.objects.new("Mattress", mesh))
    obj.location = (0.0, 0.0, 0.6)
    obj.data.materials.append(MAT_MATTRESS)
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    set_smooth(obj)
    return obj


build_mattress()
# (Ribete perimetral omitido: el colchón esculpido con Subsurf ya presenta bordes redondeados limpios)


# ---------------------------------------------------------------------------
# 6. COLCHA AZUL CON CAÍDA NATURAL Y PLIEGUES ORGÁNICOS + DOBLEZ SUPERIOR
# ---------------------------------------------------------------------------
def build_draped_duvet(name, y_min, y_max, x_half, top_z, drop_side, drop_foot, mat, wave_seed=0.0):
    """Genera una manta/colcha continua que cubre la parte superior y cae con pliegues por los laterales y pies."""
    nx, ny = 18, 16
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    grid = []
    for iy in range(ny + 1):
        ty = iy / ny  # 0 = pies (-Y), 1 = cabeza (+Y)
        row = []
        for ix in range(nx + 1):
            tx = ix / nx  # 0 = izquierda (-X), 1 = derecha (+X)
            u = (tx - 0.5) * 2.0  # -1..1

            # En los bordes laterales (|u| > 0.78) la colcha cae suavemente hacia abajo
            side_t = max(0.0, (abs(u) - 0.76) / 0.24)
            # En el pie (ty < 0.16) también cae ligeramente si drop_foot > 0
            foot_t = max(0.0, (0.16 - ty) / 0.16) if drop_foot > 0 else 0.0

            x = math.copysign(min(abs(u) / 0.76, 1.0) * x_half, u)
            # Pequeño vuelo exterior al caer por el lateral
            if side_t > 0:
                x += math.copysign(0.055 * math.sin(side_t * math.pi * 0.5) + 0.022 * side_t, u)
                # Ondulación de pliegues en la caída lateral
                x += math.copysign(math.sin(ty * 13.0 + wave_seed) * 0.016 * side_t, u)

            y = y_min + ty * (y_max - y_min)
            if foot_t > 0:
                y -= 0.045 * foot_t

            # Altura Z: superficie mullida + caída suave por lados y pies
            z = top_z
            # Pliegues suaves diagonales sobre la cama
            fold = (
                math.sin(u * 4.5 + ty * 5.2 + wave_seed) * 0.016
                + math.cos(u * 8.0 - ty * 3.5 + wave_seed) * 0.008
            ) * (1.0 - 0.65 * max(side_t, foot_t))
            z += fold
            # Caída lateral y frontal redondeada
            z -= (side_t ** 1.45) * drop_side
            z -= (foot_t ** 1.45) * drop_foot
            # Ligero levantamiento orgánico en el borde superior (doblez)
            if ty > 0.88:
                z += math.sin((ty - 0.88) / 0.12 * math.pi) * 0.022 * (1.0 - side_t)

            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((grid[iy][ix], grid[iy][ix + 1], grid[iy + 1][ix + 1], grid[iy + 1][ix]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = link_obj(bpy.data.objects.new(name, mesh))
    obj.data.materials.append(mat)
    solid = obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.048
    solid.offset = 0.0
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    set_smooth(obj)
    return obj


# Colcha principal azul cubriendo 2/3 de la cama y cayendo por los laterales
build_draped_duvet(
    "Duvet_Blue",
    y_min=-1.39, y_max=0.48,
    x_half=0.985, top_z=0.775,
    drop_side=0.30, drop_foot=0.14,
    mat=MAT_DUVET_BLUE, wave_seed=0.7,
)

# Doblez superior vuelto de la colcha (forro azul cielo claro con relieve mullido)
build_draped_duvet(
    "Duvet_TopCuff",
    y_min=0.22, y_max=0.56,
    x_half=1.005, top_z=0.832,
    drop_side=0.26, drop_foot=0.0,
    mat=MAT_DUVET_CUFF, wave_seed=2.1,
)

# Manta / plaid terracota doblada a los pies de la cama con textura de pliegues
build_draped_duvet(
    "Throw_Terracotta",
    y_min=-1.32, y_max=-0.72,
    x_half=1.015, top_z=0.822,
    drop_side=0.33, drop_foot=0.0,
    mat=MAT_THROW_TERRA, wave_seed=4.3,
)


# ---------------------------------------------------------------------------
# 7. ALMOHADAS ORGÁNICAS ESCULPIDAS + COJÍN REDONDO ABOTONADO
# ---------------------------------------------------------------------------
def build_pillow(name, size, loc, rot, mat, asym=0.0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=4, use_grid_fill=True)
    sx, sy, sz = size
    for v in bm.verts:
        nx = v.co.x * 2.0  # -1..1
        ny = v.co.y * 2.0
        nz = v.co.z * 2.0
        # Forma mullida de almohada: abombada en el centro, pellizcada en las costuras del borde
        r2 = min(1.0, (nx * nx + ny * ny) * 0.55)
        puff = math.cos(r2 * math.pi * 0.5)
        # Ligero hundimiento central natural
        dimple = math.exp(-((nx * 1.4) ** 2 + (ny * 1.6) ** 2)) * 0.14
        # Orejitas suaves en las esquinas
        corner = (abs(nx) * abs(ny)) ** 2
        v.co.x = nx * 0.5 * sx * (1.0 + 0.07 * corner)
        v.co.y = ny * 0.5 * sy * (1.0 + 0.07 * corner)
        v.co.z = nz * 0.5 * sz * (0.18 + 0.92 * puff - dimple)
        # Pequeña asimetría orgánica
        v.co.z += math.sin(nx * 2.4 + asym) * 0.012
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = link_obj(bpy.data.objects.new(name, mesh))
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    set_smooth(obj)
    return obj


# Dos almohadas principales con ligera variación de ángulo y volumen
build_pillow("Pillow_Left", (0.78, 0.48, 0.24), (-0.46, 1.06, 0.85), (math.radians(-22), math.radians(3), math.radians(5)), MAT_PILLOW, asym=0.4)
build_pillow("Pillow_Right", (0.76, 0.47, 0.23), (0.45, 1.04, 0.85), (math.radians(-25), math.radians(-4), math.radians(-7)), MAT_PILLOW, asym=2.2)

# Cojín decorativo mostaza central con hoyuelo abotonado
def build_accent_cushion():
    mesh = bpy.data.meshes.new("Cushion_Mustard")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=0.24)
    for v in bm.verts:
        r_xy = math.hypot(v.co.x, v.co.y) / 0.24
        # Aplanar en Z y crear hoyuelo central (botón)
        v.co.z *= 0.42
        pinch = math.exp(-(r_xy * 3.2) ** 2) * 0.045
        v.co.z -= math.copysign(pinch, v.co.z)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj(bpy.data.objects.new("Cushion_Mustard", mesh))
    obj.location = (0.04, 0.76, 0.88)
    obj.rotation_euler = (math.radians(-38), math.radians(6), math.radians(-12))
    obj.data.materials.append(MAT_PILLOW_ACCENT)
    set_smooth(obj)

    # Botón central de tela crema
    make_lathe("Cushion_Button", [(0.0, 0.0), (0.028, 0.0), (0.028, 0.018), (0.0, 0.024)], (0.04, 0.71, 0.915), MAT_WOOD_DARK, segs=12)


build_accent_cushion()


# ---------------------------------------------------------------------------
# 8. APLICAR MODIFICADORES, AUDITAR POLÍGONOS Y EXPORTAR .blend + .glb
# ---------------------------------------------------------------------------
total_tris = 0
for obj in list(col.objects):
    if obj.type == "MESH":
        apply_all_modifiers(obj)
        # Contar triángulos reales
        obj.data.calc_loop_triangles()
        total_tris += len(obj.data.loop_triangles)

print(f"[Cama_Z1] Objetos (.blend): {len(col.objects)} | Materiales: {len(bpy.data.materials)} | Triángulos: {total_tris}")

bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
print(f"[Cama_Z1] Guardado .blend en {BLEND_OUT}")

# Optimización para exportación GLB: unir mallas por material (reduce draw calls de 40 a <=11)
by_mat = {}
for obj in list(col.objects):
    if obj.type == "MESH" and obj.data.materials:
        mname = obj.data.materials[0].name
        by_mat.setdefault(mname, []).append(obj)

bpy.ops.object.select_all(action="DESELECT")
for mname, objs in by_mat.items():
    if len(objs) > 1:
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        objs[0].name = f"Bed_{mname}"
        objs[0].select_set(False)
    else:
        objs[0].name = f"Bed_{mname}"

print(f"[Cama_Z1] Mallas optimizadas para GLB: {len(col.objects)}")

bpy.ops.export_scene.gltf(
    filepath=GLB_OUT,
    export_format="GLB",
    use_selection=False,
    export_yup=True,
    export_apply=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_normals=True,
    export_texcoords=True,
)
size_kb = os.path.getsize(GLB_OUT) / 1024.0
print(f"[Cama_Z1] Exportado .glb en {GLB_OUT} ({size_kb:.1f} KB)")
