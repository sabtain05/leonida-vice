#[repr(C)]
#[derive(Clone, Copy, Debug)]
pub struct Vec2 {
    pub x: f32,
    pub y: f32,
}

#[repr(C)]
#[derive(Clone, Copy, Debug)]
pub struct Aabb {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}

#[no_mangle]
pub extern "C" fn clamp_f32(v: f32, lo: f32, hi: f32) -> f32 {
    if v < lo {
        lo
    } else if v > hi {
        hi
    } else {
        v
    }
}

#[no_mangle]
pub extern "C" fn resolve_circle_aabb(
    cx: f32,
    cy: f32,
    radius: f32,
    bx: f32,
    by: f32,
    bw: f32,
    bh: f32,
) -> Vec2 {
    let closest_x = clamp_f32(cx, bx, bx + bw);
    let closest_y = clamp_f32(cy, by, by + bh);
    let dx = cx - closest_x;
    let dy = cy - closest_y;
    let d2 = dx * dx + dy * dy;
    if d2 < radius * radius {
        let d = if d2 > 0.0001 { d2.sqrt() } else { 0.001 };
        let overlap = radius - d;
        return Vec2 {
            x: cx + (dx / d) * overlap,
            y: cy + (dy / d) * overlap,
        };
    }
    Vec2 { x: cx, y: cy }
}

#[no_mangle]
pub extern "C" fn integrate_drift_velocity(
    vx: f32,
    vy: f32,
    angle: f32,
    speed: f32,
    drifting: u8,
    dt: f32,
) -> Vec2 {
    let target_vx = angle.cos() * speed;
    let target_vy = angle.sin() * speed;
    let grip = if drifting != 0 { 2.4 } else { 8.5 };
    let factor = clamp_f32(grip * dt, 0.0, 1.0);
    Vec2 {
        x: vx + (target_vx - vx) * factor,
        y: vy + (target_vy - vy) * factor,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pushes_circle_outside_building() {
        let out = resolve_circle_aabb(105.0, 110.0, 12.0, 100.0, 100.0, 50.0, 50.0);
        assert!(out.x <= 100.0 || out.y <= 100.0);
    }
}
