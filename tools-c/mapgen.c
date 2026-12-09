#include <stdio.h>
#include <stdlib.h>

static unsigned int lcg_state = 1337u;

static double next_rand(void) {
    lcg_state = (lcg_state * 16807u) % 2147483647u;
    return (double)(lcg_state - 1u) / 2147483646.0;
}

int main(void) {
    const int world_size = 3200;
    const int beach_x = 2720;
    const int block_size = 320;
    const int road_width = 96;
    const int sidewalk = 14;
    const int cols = beach_x / block_size;
    const int rows = world_size / block_size;
    int first = 1;

    printf("{\"worldSize\":%d,\"beachX\":%d,\"buildings\":[", world_size, beach_x);
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            int bx = c * block_size + road_width + sidewalk + 8;
            int by = r * block_size + road_width + sidewalk + 8;
            int bw = block_size - road_width - sidewalk * 2 - 16;
            int bh = block_size - road_width - sidewalk * 2 - 16;
            double z = 0.09 + next_rand() * 0.22;
            const char *zone = (bx > 2200) ? "beach" : ((bx >= 1600 && by < 1650) ? "neon" : ((by < 1650) ? "downtown" : "port"));
            if (!first) printf(",");
            first = 0;
            printf("{\"x\":%d,\"y\":%d,\"w\":%d,\"h\":%d,\"z\":%.3f,\"zone\":\"%s\"}", bx, by, bw, bh, z, zone);
        }
    }
    printf("]}\n");
    return 0;
}