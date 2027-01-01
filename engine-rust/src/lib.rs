#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Vec2 {
    pub x: f32,
    pub y: f32,
}

#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Vec3 {
    pub x: f32,
    pub y: f32,
    pub z: f32,
}

#[repr(C)]
#[derive(Clone, Copy, Debug)]
pub struct Aabb {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}

#[repr(C)]
#[derive(Clone, Copy, Debug)]
pub struct BuildingBox3D {
    pub cx: f32,
    pub cz: f32,
    pub width: f32,
    pub depth: f32,
    pub height: f32,
}

#[repr(C)]
#[derive(Clone, Copy, Debug)]
pub struct HypercarSpec {
    pub max_speed: f32,
    pub accel: f32,
    pub brake_force: f32,
    pub aero_drag: f32,
    pub steer_rate: f32,
    pub drift_rate: f32,
}

#[repr(C)]
#[derive(Clone, Copy, Debug)]
pub struct HypercarState {
    pub x: f32,
    pub y: f32,
    pub z: f32,
    pub heading: f32,
    pub speed: f32,
    pub steer_angle: f32,
    pub body_roll: f32,
    pub body_pitch: f32,
    pub gear: u8,
    pub rpm_ratio: f32,
    pub nitro_pct: f32,
    pub nitro_active: u8,
    pub drift_accum: f32,
    pub on_sand: u8,
    pub hp: f32,
    pub wrecked: u8,
    pub exhaust_pop: u8,
}

#[repr(C)]
#[derive(Clone, Copy, Debug)]
pub struct CarCrashResult {
    pub collided: u8,
    pub impact_speed: f32,
    pub damage: f32,
    pub push_x: f32,
    pub push_z: f32,
}

pub const BEACH_X: f32 = 276.0;
pub const WATER_X: f32 = 338.0;
pub const BEACH_SAND_X: f32 = 278.0;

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
pub extern "C" fn sample_ground_height(x: f32, z: f32) -> f32 {
    if x <= BEACH_X - 8.2 {
        return 0.0;
    }
    if x < BEACH_X - 6.2 {
        return ((x - (BEACH_X - 8.2)) / 2.0) * 0.32;
    }
    if x <= BEACH_X + 2.4 {
        return 0.32;
    }
    if x >= WATER_X + 6.0 {
        return -0.35;
    }
    let span = WATER_X - (BEACH_X + 2.4);
    let t = clamp_f32((x - (BEACH_X + 2.4)) / span, 0.0, 1.0);
    let base = (1.0 - t) * 0.34 + (t * std::f32::consts::PI).sin() * 0.14;
    let ripple = (z * 0.03).sin() * 0.04 * (1.0 - t);
    (base + ripple).max(0.0)
}

#[no_mangle]
pub extern "C" fn has_forward_traffic_obstacle(
    ax: f32,
    az: f32,
    a_heading: f32,
    bx: f32,
    bz: f32,
    look_dist: f32,
) -> u8 {
    let fx = a_heading.sin();
    let fz = a_heading.cos();
    let dx = bx - ax;
    let dz = bz - az;
    let forward = dx * fx + dz * fz;
    if forward > 0.5 && forward < look_dist {
        let lateral = (dx * fz - dz * fx).abs();
        if lateral < 3.1 {
            return 1;
        }
    }
    0
}

#[no_mangle]
pub extern "C" fn resolve_car_to_car_collision(
    ax: f32,
    az: f32,
    a_heading: f32,
    a_speed: f32,
    bx: f32,
    bz: f32,
    b_heading: f32,
    b_speed: f32,
) -> CarCrashResult {
    let min_dist = 2.76_f32;
    let offsets = [1.4_f32, -1.4_f32];
    let (sa, ca) = (a_heading.sin(), a_heading.cos());
    let (sb, cb) = (b_heading.sin(), b_heading.cos());

    let mut deepest = 0.0_f32;
    let mut nx = 0.0_f32;
    let mut nz = 0.0_f32;

    for oa in offsets {
        let cax = ax + sa * oa;
        let caz = az + ca * oa;
        for ob in offsets {
            let cbx = bx + sb * ob;
            let cbz = bz + cb * ob;
            let dx = cax - cbx;
            let dz = caz - cbz;
            let d2 = dx * dx + dz * dz;
            if d2 < min_dist * min_dist {
                let d = if d2 > 0.0001 { d2.sqrt() } else { 0.001 };
                let overlap = min_dist - d;
                if overlap > deepest {
                    deepest = overlap;
                    nx = dx / d;
                    nz = dz / d;
                }
            }
        }
    }

    if deepest <= 0.0 {
        return CarCrashResult {
            collided: 0,
            impact_speed: 0.0,
            damage: 0.0,
            push_x: 0.0,
            push_z: 0.0,
        };
    }

    let rel_vn = (sa * a_speed - sb * b_speed) * nx + (ca * a_speed - cb * b_speed) * nz;
    let impact = if rel_vn < 0.0 { -rel_vn } else { 0.0 };
    let dmg = if impact > 11.0 { impact * 0.52 } else { 0.0 };
    CarCrashResult {
        collided: 1,
        impact_speed: impact,
        damage: dmg,
        push_x: nx * deepest * 0.5,
        push_z: nz * deepest * 0.5,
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
        if d2 > 0.0001 {
            let d = d2.sqrt();
            let overlap = radius - d;
            return Vec2 {
                x: cx + (dx / d) * overlap,
                y: cy + (dy / d) * overlap,
            };
        }
        let dl = cx - bx;
        let dr = (bx + bw) - cx;
        let dt = cy - by;
        let db = (by + bh) - cy;
        let min_d = dl.min(dr).min(dt).min(db);
        if (min_d - dl).abs() < 0.0001 {
            return Vec2 { x: bx - radius, y: cy };
        }
        if (min_d - dr).abs() < 0.0001 {
            return Vec2 { x: bx + bw + radius, y: cy };
        }
        if (min_d - dt).abs() < 0.0001 {
            return Vec2 { x: cx, y: by - radius };
        }
        return Vec2 { x: cx, y: by + bh + radius };
    }
    Vec2 { x: cx, y: cy }
}

#[no_mangle]
pub extern "C" fn resolve_entity_building_3d(
    ex: f32,
    ez: f32,
    radius: f32,
    b: BuildingBox3D,
) -> Vec2 {
    let half_w = b.width * 0.5 + radius;
    let half_d = b.depth * 0.5 + radius;
    let dx = ex - b.cx;
    let dz = ez - b.cz;
    if dx.abs() < half_w && dz.abs() < half_d {
        let ox = half_w - dx.abs();
        let oz = half_d - dz.abs();
        if ox < oz {
            let push = if dx >= 0.0 { ox } else { -ox };
            return Vec2 { x: ex + push, y: ez };
        } else {
            let push = if dz >= 0.0 { oz } else { -oz };
            return Vec2 { x: ex, y: ez + push };
        }
    }
    Vec2 { x: ex, y: ez }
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

#[no_mangle]
pub extern "C" fn compute_hypercar_gear(speed: f32, max_speed: f32) -> u8 {
    if max_speed <= 0.01 {
        return 1;
    }
    let ratio = clamp_f32(speed.abs() / max_speed, 0.0, 1.0);
    let gear = (ratio * 6.0).ceil() as u8;
    if gear < 1 {
        1
    } else if gear > 6 {
        6
    } else {
        gear
    }
}

#[no_mangle]
pub extern "C" fn step_hypercar_physics(
    mut state: HypercarState,
    spec: HypercarSpec,
    throttle: f32,
    steer_input: f32,
    drifting: u8,
    nitro_input: u8,
    dt: f32,
) -> HypercarState {
    if state.wrecked != 0 {
        state.speed = 0.0;
        state.y = sample_ground_height(state.x, state.z);
        return state;
    }
    let safe_dt = clamp_f32(dt, 0.001, 0.05);
    let prev_gear = state.gear.max(1);
    let is_drifting = drifting != 0;
    let on_sand = state.x >= BEACH_SAND_X;
    state.on_sand = if on_sand { 1 } else { 0 };
    let braking = (throttle < 0.0 && state.speed > 1.5) || is_drifting;

    let wants_boost = nitro_input != 0 && throttle > 0.0 && state.nitro_pct > 4.0;
    state.nitro_active = if wants_boost { 1 } else { 0 };
    if wants_boost {
        state.nitro_pct = clamp_f32(state.nitro_pct - 28.0 * safe_dt, 0.0, 100.0);
    } else {
        let recharge = if is_drifting && state.speed.abs() > 16.0 { 22.0 } else { 9.5 };
        state.nitro_pct = clamp_f32(state.nitro_pct + recharge * safe_dt, 0.0, 100.0);
    }

    let surface_mult = if wants_boost { 1.28 } else if on_sand { 0.84 } else { 1.0 };
    let eff_max = spec.max_speed.max(1.0) * surface_mult;
    let eff_accel = spec.accel * if wants_boost { 1.65 } else { 1.0 };

    if throttle > 0.0 {
        let ratio = clamp_f32(state.speed.abs() / eff_max, 0.0, 1.0);
        let drag_factor = (1.0 - ratio * clamp_f32(spec.aero_drag, 0.1, 0.85)).max(0.18);
        state.speed = clamp_f32(
            state.speed + eff_accel * throttle * drag_factor * safe_dt,
            -spec.max_speed * 0.35,
            eff_max,
        );
    } else if throttle < 0.0 {
        let decel = if state.speed > 0.0 {
            spec.brake_force
        } else {
            spec.accel * 0.65
        };
        state.speed = clamp_f32(
            state.speed + throttle * decel * safe_dt,
            -spec.max_speed * 0.32,
            eff_max,
        );
    } else {
        let coast = if on_sand { 0.32_f32 } else { 0.42_f32 };
        state.speed *= coast.powf(safe_dt);
    }

    if is_drifting && state.speed.abs() > 12.0 {
        state.speed *= 0.76_f32.powf(safe_dt);
        state.drift_accum += safe_dt;
    } else {
        state.drift_accum = (state.drift_accum - safe_dt * 1.8).max(0.0);
    }

    let target_steer = clamp_f32(steer_input, -1.0, 1.0) * 0.46;
    state.steer_angle += (target_steer - state.steer_angle) * clamp_f32(11.0 * safe_dt, 0.0, 1.0);

    if state.speed.abs() > 1.0 {
        let steer_scale = clamp_f32(state.speed.abs() / 14.0, 0.0, 1.0);
        let turn_rate = if is_drifting {
            spec.drift_rate
        } else {
            spec.steer_rate
        } * steer_scale;
        let dir = if state.speed >= 0.0 { 1.0 } else { -1.0 };
        state.heading += steer_input * turn_rate * dir * safe_dt;
    }

    state.x = clamp_f32(state.x + state.heading.sin() * state.speed * safe_dt, -335.0, 334.0);
    state.z = clamp_f32(state.z + state.heading.cos() * state.speed * safe_dt, -335.0, 335.0);
    state.y = sample_ground_height(state.x, state.z);

    let speed_norm = clamp_f32(state.speed.abs() / 48.0, 0.0, 1.0);
    let target_roll = -steer_input * speed_norm * if is_drifting { 0.085 } else { 0.048 };
    let target_pitch = if wants_boost {
        -0.045
    } else if throttle > 0.0 {
        -0.028
    } else if braking {
        0.042
    } else {
        0.0
    } * clamp_f32(state.speed.abs() / 30.0, 0.0, 1.0);

    let susp_blend = clamp_f32(9.0 * safe_dt, 0.0, 1.0);
    state.body_roll += (target_roll - state.body_roll) * susp_blend;
    state.body_pitch += (target_pitch - state.body_pitch) * susp_blend;

    let new_gear = compute_hypercar_gear(state.speed, spec.max_speed);
    let sr = clamp_f32(state.speed.abs() / spec.max_speed.max(1.0), 0.0, 1.0);
    state.rpm_ratio = clamp_f32((sr * 6.0 - f32::from(new_gear - 1)) * 0.8 + 0.2, 0.15, 1.0);
    state.exhaust_pop = if (new_gear > prev_gear && state.speed > 26.0) || wants_boost {
        1
    } else {
        0
    };
    state.gear = new_gear;
    state
}

#[no_mangle]
pub extern "C" fn sample_ocean_wave(world_x: f32, world_z: f32, time: f32) -> f32 {
    let w1 = (world_z * 0.075 + time * 1.45 + world_x * 0.04).sin() * 0.24;
    let w2 = (world_x * 0.11 - time * 1.9 + world_z * 0.05).cos() * 0.14;
    let w3 = ((world_x + world_z) * 0.22 + time * 2.5).sin() * 0.06;
    w1 + w2 + w3
}

#[cfg(test)]
mod tests {
    use super::*;

    fn thrax_spec() -> HypercarSpec {
        HypercarSpec {
            max_speed: 108.0,
            accel: 64.0,
            brake_force: 92.0,
            aero_drag: 0.42,
            steer_rate: 1.75,
            drift_rate: 2.45,
        }
    }

    fn base_state(x: f32) -> HypercarState {
        HypercarState {
            x,
            y: sample_ground_height(x, 0.0),
            z: 0.0,
            heading: 0.0,
            speed: 0.0,
            steer_angle: 0.0,
            body_roll: 0.0,
            body_pitch: 0.0,
            gear: 1,
            rpm_ratio: 0.2,
            nitro_pct: 100.0,
            nitro_active: 0,
            drift_accum: 0.0,
            on_sand: 0,
            hp: 100.0,
            wrecked: 0,
            exhaust_pop: 0,
        }
    }

    #[test]
    fn pushes_circle_outside_building() {
        let out = resolve_circle_aabb(105.0, 110.0, 12.0, 100.0, 100.0, 50.0, 50.0);
        assert!(out.x <= 100.0 || out.y <= 100.0);
    }

    #[test]
    fn resolves_3d_centered_florida_building_collision() {
        let b = BuildingBox3D {
            cx: 210.0,
            cz: 42.0,
            width: 47.0,
            depth: 47.0,
            height: 24.0,
        };
        let out = resolve_entity_building_3d(232.0, 42.0, 2.4, b);
        assert!(out.x >= 210.0 + 23.5 + 2.39);
    }

    #[test]
    fn hypercar_accelerates_shifts_gears_and_triggers_backfire() {
        let spec = thrax_spec();
        let mut st = base_state(258.0);
        let mut saw_pop = false;
        for _ in 0..80 {
            st = step_hypercar_physics(st, spec, 1.0, 0.0, 0, 0, 0.05);
            if st.exhaust_pop == 1 {
                saw_pop = true;
            }
        }
        assert!(st.speed > 75.0);
        assert!(st.gear >= 5);
        assert!(saw_pop);
    }

    #[test]
    fn nitrous_boost_surpasses_base_top_speed_and_recharges_on_drift() {
        let spec = thrax_spec();
        let mut st = base_state(258.0);
        for _ in 0..60 {
            st = step_hypercar_physics(st, spec, 1.0, 0.0, 0, 1, 0.05);
        }
        assert!(st.speed > spec.max_speed);
        assert!(st.nitro_pct < 30.0);
        let drained = st.nitro_pct;
        for _ in 0..20 {
            st = step_hypercar_physics(st, spec, 0.0, 0.5, 1, 0, 0.05);
        }
        assert!(st.nitro_pct > drained + 10.0);
        assert!(st.drift_accum > 0.5);
    }

    #[test]
    fn beach_sand_elevates_vehicle_flush_and_applies_sand_drag() {
        let spec = thrax_spec();
        let mut st = base_state(295.0);
        for _ in 0..40 {
            st = step_hypercar_physics(st, spec, 1.0, 0.0, 0, 0, 0.05);
        }
        assert_eq!(st.on_sand, 1);
        assert!(st.y > 0.2);
        assert!(st.speed <= spec.max_speed * 0.85);
    }

    #[test]
    fn detects_head_on_traffic_and_resolves_solid_car_crash() {
        let blocked = has_forward_traffic_obstacle(252.0, 0.0, 0.0, 252.0, 10.0, 15.5);
        assert_eq!(blocked, 1);
        let crash = resolve_car_to_car_collision(252.0, 0.0, 0.0, 50.0, 252.0, 4.2, std::f32::consts::PI, 40.0);
        assert_eq!(crash.collided, 1);
        assert!(crash.impact_speed >= 85.0);
        assert!(crash.damage > 40.0);
    }

    #[test]
    fn ocean_wave_stays_within_physical_bounds() {
        for i in 0..20 {
            let h = sample_ocean_wave(360.0 + i as f32 * 5.0, -40.0 + i as f32 * 7.0, i as f32 * 0.4);
            assert!(h.abs() <= 0.45);
        }
    }
}
