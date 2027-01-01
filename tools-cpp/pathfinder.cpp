#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <cstring>
#include <iostream>
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>

struct GridPos {
    int col;
    int row;
};

struct SearchNode {
    int col;
    int row;
    int dir;
    double g;
    double f;
    bool operator>(const SearchNode& other) const { return f > other.f; }
};

static constexpr int COLS = 8;
static constexpr int ROWS = 9;
static constexpr int BLOCK = 84;
static constexpr int ORIGIN_X = -336;
static constexpr int ORIGIN_Z = -336;

static int state_key(int col, int row) { return row * COLS + col; }
static int world_x(int col) { return ORIGIN_X + col * BLOCK; }
static int world_z(int row) { return ORIGIN_Z + row * BLOCK; }

static std::string district_for(int col, int row) {
    int wx = world_x(col);
    int wz = world_z(row);
    if (wx >= 168) return "OCEAN DRIVE";
    if (wz > 80) return "PORT LEONIDA";
    return "BRICKELL DOWNTOWN";
}

static bool has_red_signal(int col, int row, int sim_sec) {
    int wx = world_x(col);
    int wz = world_z(row);
    bool is_signalized = (wx == 0 || wx == 84 || wx == 168) && (wz == -84 || wz == 0 || wz == 84);
    if (!is_signalized) return false;
    int phase = (sim_sec / 6) % 2;
    int idx = ((wx / 84) + ((wz + 84) / 84)) % 2;
    return phase != idx;
}

static bool has_wreck_obstruction(int col, int row) {
    return (col == 4 && row == 4) || (col == 6 && row == 3);
}

static double road_segment_cost(
    int col, int row, bool nitro_mode, bool avoid_wrecks, bool is_straight, int sim_sec
) {
    int wx = world_x(col);
    double cost = 1.0;
    if (wx >= 252) cost = 1.25;
    else if (wx <= 0 && world_z(row) <= 0) cost = 1.15;

    if (nitro_mode && is_straight) {
        cost *= 0.78;
    }
    if (has_red_signal(col, row, sim_sec)) {
        cost += nitro_mode ? 0.15 : 0.45;
    }
    if (avoid_wrecks && has_wreck_obstruction(col, row)) {
        cost += 3.5;
    }
    return cost;
}

static std::vector<GridPos> find_vcpd_pursuit_route(
    GridPos start, GridPos goal, bool nitro_mode, bool avoid_wrecks, int sim_sec
) {
    auto heuristic = [&](int c, int r) {
        double scale = nitro_mode ? 0.78 : 1.0;
        return static_cast<double>(std::abs(c - goal.col) + std::abs(r - goal.row)) * scale;
    };

    std::priority_queue<SearchNode, std::vector<SearchNode>, std::greater<SearchNode>> open;
    std::unordered_map<int, double> best_g;
    std::unordered_map<int, int> parent;

    int start_k = state_key(start.col, start.row);
    int goal_k = state_key(goal.col, goal.row);
    open.push({start.col, start.row, -1, 0.0, heuristic(start.col, start.row)});
    best_g[start_k] = 0.0;

    const int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!open.empty()) {
        SearchNode cur = open.top();
        open.pop();
        int ck = state_key(cur.col, cur.row);
        if (ck == goal_k) break;
        if (cur.g > best_g[ck] + 1e-6) continue;

        for (int d = 0; d < 4; ++d) {
            int nc = cur.col + dirs[d][0];
            int nr = cur.row + dirs[d][1];
            if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
            int nk = state_key(nc, nr);
            bool is_straight = (cur.dir == -1 || cur.dir == d);
            double turn_penalty = is_straight ? 0.0 : (nitro_mode ? 0.55 : 0.35);
            double ng = cur.g + road_segment_cost(nc, nr, nitro_mode, avoid_wrecks, is_straight, sim_sec) + turn_penalty;
            if (!best_g.count(nk) || ng < best_g[nk]) {
                best_g[nk] = ng;
                parent[nk] = ck;
                open.push({nc, nr, d, ng, ng + heuristic(nc, nr)});
            }
        }
    }

    std::vector<GridPos> path;
    if (!parent.count(goal_k) && start_k != goal_k) return path;
    for (int k = goal_k; ; k = parent[k]) {
        path.push_back({k % COLS, k / COLS});
        if (k == start_k) break;
    }
    std::reverse(path.begin(), path.end());
    return path;
}

static GridPos parse_pair(const char* arg, GridPos fallback) {
    int c = fallback.col;
    int r = fallback.row;
    if (std::sscanf(arg, "%d,%d", &c, &r) == 2) {
        c = std::max(0, std::min(COLS - 1, c));
        r = std::max(0, std::min(ROWS - 1, r));
        return {c, r};
    }
    return fallback;
}

int main(int argc, char** argv) {
    GridPos start{1, 1};
    GridPos goal{7, 4};
    bool json_mode = false;
    bool nitro_mode = false;
    bool avoid_wrecks = false;
    int sim_sec = 0;

    for (int i = 1; i < argc; ++i) {
        if (std::strcmp(argv[i], "--json") == 0) {
            json_mode = true;
        } else if (std::strcmp(argv[i], "--nitro") == 0) {
            nitro_mode = true;
        } else if (std::strcmp(argv[i], "--avoid-wrecks") == 0) {
            avoid_wrecks = true;
        } else if (std::strcmp(argv[i], "--time-sec") == 0 && i + 1 < argc) {
            sim_sec = std::max(0, std::atoi(argv[++i]));
        } else if (std::strcmp(argv[i], "--from") == 0 && i + 1 < argc) {
            start = parse_pair(argv[++i], start);
        } else if (std::strcmp(argv[i], "--to") == 0 && i + 1 < argc) {
            goal = parse_pair(argv[++i], goal);
        }
    }

    auto route = find_vcpd_pursuit_route(start, goal, nitro_mode, avoid_wrecks, sim_sec);
    double total_meters = route.empty() ? 0.0 : static_cast<double>(route.size() - 1) * BLOCK;
    double cruise_mps = nitro_mode ? 115.0 : 88.0;
    double eta_sec = total_meters / cruise_mps;

    if (json_mode) {
        std::cout << "{\"unit\":\"VCPD Vice Interceptor\",\"nitroMode\":" << (nitro_mode ? "true" : "false")
                  << ",\"avoidWrecks\":" << (avoid_wrecks ? "true" : "false")
                  << ",\"distanceMeters\":" << total_meters << ",\"etaSeconds\":" << eta_sec
                  << ",\"waypoints\":[";
        for (size_t i = 0; i < route.size(); ++i) {
            if (i > 0) std::cout << ",";
            std::cout << "{\"col\":" << route[i].col << ",\"row\":" << route[i].row
                      << ",\"x\":" << world_x(route[i].col) << ",\"z\":" << world_z(route[i].row)
                      << ",\"district\":\"" << district_for(route[i].col, route[i].row) << "\"}";
        }
        std::cout << "]}\n";
        return 0;
    }

    std::cout << "VCPD Interceptor Pursuit Route (" << route.size() << " intersections, "
              << total_meters << "m, ETA " << eta_sec << "s"
              << (nitro_mode ? ", NITRO" : "")
              << (avoid_wrecks ? ", WRECK-AVOID" : "") << "):\n";
    for (size_t i = 0; i < route.size(); ++i) {
        int wx = world_x(route[i].col);
        int wz = world_z(route[i].row);
        std::cout << "  " << (i + 1) << ". (" << wx << ", " << wz << ") ["
                  << district_for(route[i].col, route[i].row) << "]\n";
    }
    return 0;
}