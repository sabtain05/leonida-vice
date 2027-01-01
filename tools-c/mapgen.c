#include <math.h>
#include <stdio.h>
#include <stdlib.h>

static unsigned int lcg_state = 20270101u;

static double next_rand(void) {
    lcg_state = (lcg_state * 16807u) % 2147483647u;
    return (double)(lcg_state - 1u) / 2147483646.0;
}

static double sample_ground_height(double x, double z) {
    const double beach_x = 276.0;
    const double water_x = 338.0;
    if (x <= beach_x - 8.2) return 0.0;
    if (x < beach_x - 6.2) return ((x - (beach_x - 8.2)) / 2.0) * 0.32;
    if (x <= beach_x + 2.4) return 0.32;
    if (x >= water_x + 6.0) return -0.35;
    double span = water_x - (beach_x + 2.4);
    double t = (x - (beach_x + 2.4)) / span;
    if (t < 0.0) t = 0.0;
    if (t > 1.0) t = 1.0;
    double base = (1.0 - t) * 0.34 + sin(t * 3.1415926535) * 0.14;
    double ripple = sin(z * 0.03) * 0.04 * (1.0 - t);
    double h = base + ripple;
    return h > 0.0 ? h : 0.0;
}

int main(void) {
    const int world_size = 760;
    const int block_size = 84;
    const int road_width = 24;
    const int beach_x = 276;
    const int water_x = 338;
    const char *hotel_names[6] = {
        "OCEAN PALMS", "STARLIGHT", "VICE ROYAL", "CORAL BAY", "SUNSET CLUB", "MIAMI GRAND"
    };
    const char *neon_colors[5] = {
        "#ff3b9a", "#22d3ee", "#fbbf24", "#34d399", "#fb7185"
    };

    printf("{\"world\":\"Florida 3D Open World\",\"version\":\"4.0.0\",\"worldSize\":%d,\"blockSize\":%d,\"roadWidth\":%d,\"beachX\":%d,\"waterX\":%d,",
           world_size, block_size, road_width, beach_x, water_x);

    printf("\"buildings\":[");
    int first = 1;
    int idx = 0;
    for (int x = -336; x < beach_x - 42; x += block_size) {
        for (int z = -336; z < 294; z += block_size) {
            idx++;
            double bx = x + block_size * 0.5;
            double bz = z + block_size * 0.5;
            double cw = (block_size - road_width) - 13.0;
            double cd = (block_size - road_width) - 13.0;
            int is_ocean_drive = bx > 140.0;
            int is_downtown = (bx < 40.0 && bz < 60.0);

            double height = is_ocean_drive
                ? (15.0 + (double)((idx * 7) % 14))
                : (is_downtown ? (44.8 + (double)((idx * 17) % 44)) : (28.8 + (double)((idx * 13) % 24)));
            const char *district = is_ocean_drive
                ? "OCEAN DRIVE"
                : (is_downtown ? "BRICKELL DOWNTOWN" : "PORT LEONIDA");
            const char *style = is_ocean_drive
                ? "art_deco_hotel"
                : (is_downtown ? "glass_skyscraper" : "coastal_tower");

            if (!first) printf(",");
            first = 0;
            printf("{\"x\":%.1f,\"z\":%.1f,\"w\":%.1f,\"d\":%.1f,\"h\":%.1f,\"district\":\"%s\",\"style\":\"%s\"",
                   bx, bz, cw, cd, height, district, style);
            if (is_ocean_drive) {
                printf(",\"neonSign\":\"%s\",\"neonColor\":\"%s\"",
                       hotel_names[idx % 6], neon_colors[idx % 5]);
            } else if (is_downtown) {
                printf(",\"hasSpire\":true,\"emissiveWindows\":true");
            }
            printf("}");
        }
    }
    printf("],");

    printf("\"sandElevationProfile\":[");
    for (int sx = 268; sx <= 338; sx += 10) {
        if (sx > 268) printf(",");
        printf("{\"x\":%d,\"y\":%.3f}", sx, sample_ground_height((double)sx, 0.0));
    }
    printf("],");

    printf("\"palms\":[");
    first = 1;
    for (int z = -310; z <= 310; z += 22) {
        double h = 10.5 + fabs(sin((double)z * 0.31)) * 4.5;
        double lean_x = 1.4 + sin((double)z * 0.21) * 1.1;
        double lean_z = cos((double)z * 0.17) * 0.9;
        if (!first) printf(",");
        first = 0;
        printf("{\"x\":%.1f,\"y\":%.3f,\"z\":%d,\"h\":%.2f,\"leanX\":%.2f,\"leanZ\":%.2f}",
               beach_x + 5.5, sample_ground_height(beach_x + 5.5, (double)z), z, h, lean_x, lean_z);
    }
    printf("],");

    printf("\"trafficSignals\":[");
    first = 1;
    const int sig_x[3] = {168, 84, 0};
    const int sig_z[3] = {-84, 0, 84};
    for (int i = 0; i < 3; i++) {
        for (int j = 0; j < 3; j++) {
            if (!first) printf(",");
            first = 0;
            printf("{\"x\":%.1f,\"z\":%.1f,\"cycleSec\":6,\"phaseOffset\":%d}",
                   sig_x[i] + 12.2, sig_z[j] - 12.2, (i * 3 + j) % 2);
        }
    }
    printf("],");

    printf("\"seagulls\":[");
    for (int i = 0; i < 10; i++) {
        if (i > 0) printf(",");
        printf("{\"centerX\":%d,\"centerZ\":%d,\"radius\":%d,\"altitude\":%.1f,\"speed\":%.2f}",
               beach_x + 26 + (i % 3) * 28, -160 + i * 38, 18 + (i % 4) * 9,
               19.0 + (double)(i % 5) * 4.5, 0.34 + (double)(i % 3) * 0.08);
    }
    printf("],");

    printf("\"landmarks\":{\"welcomeArch\":{\"text\":\"WELCOME TO LEONIDA\",\"x\":252,\"z\":56,\"height\":11.55,\"neonTrim\":\"#ff3b9a\"},\"lifeguardTowers\":[");
    for (int i = 0; i < 4; i++) {
        if (i > 0) printf(",");
        int tz = -210 + i * 140;
        printf("{\"x\":%d,\"y\":%.3f,\"z\":%d}", beach_x + 34, sample_ground_height(beach_x + 34.0, (double)tz), tz);
    }
    printf("],\"pier\":{\"x\":%d,\"z\":65,\"length\":68},\"yachts\":[", water_x + 26);
    const int yacht_coords[4][2] = {{412, -40}, {434, 42}, {406, 128}, {453, -155}};
    for (int i = 0; i < 4; i++) {
        if (i > 0) printf(",");
        printf("{\"x\":%d,\"z\":%d,\"phase\":%.2f}", yacht_coords[i][0], yacht_coords[i][1], next_rand() * 6.28);
    }
    printf("]}}\n");
    return 0;
}