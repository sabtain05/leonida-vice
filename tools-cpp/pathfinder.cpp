#include <algorithm>
#include <cmath>
#include <iostream>
#include <queue>
#include <unordered_map>
#include <vector>

struct Node {
    int x;
    int y;
    int g;
    int f;
    bool operator>(const Node& other) const { return f > other.f; }
};

static int key_of(int x, int y, int cols) { return y * cols + x; }

static std::vector<std::pair<int, int>> find_pursuit_path(
    int cols, int rows, int sx, int sy, int gx, int gy
) {
    auto heuristic = [&](int x, int y) { return std::abs(x - gx) + std::abs(y - gy); };
    std::priority_queue<Node, std::vector<Node>, std::greater<Node>> open;
    std::unordered_map<int, int> best_g;
    std::unordered_map<int, int> parent;

    int start_k = key_of(sx, sy, cols);
    int goal_k = key_of(gx, gy, cols);
    open.push({sx, sy, 0, heuristic(sx, sy)});
    best_g[start_k] = 0;

    const int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!open.empty()) {
        Node cur = open.top();
        open.pop();
        int ck = key_of(cur.x, cur.y, cols);
        if (ck == goal_k) break;
        if (cur.g > best_g[ck]) continue;

        for (const auto& d : dirs) {
            int nx = cur.x + d[0];
            int ny = cur.y + d[1];
            if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
            int nk = key_of(nx, ny, cols);
            int ng = cur.g + 1;
            if (!best_g.count(nk) || ng < best_g[nk]) {
                best_g[nk] = ng;
                parent[nk] = ck;
                open.push({nx, ny, ng, ng + heuristic(nx, ny)});
            }
        }
    }

    std::vector<std::pair<int, int>> path;
    if (!parent.count(goal_k) && start_k != goal_k) return path;
    for (int k = goal_k; ; k = parent[k]) {
        path.push_back({k % cols, k / cols});
        if (k == start_k) break;
    }
    std::reverse(path.begin(), path.end());
    return path;
}

int main() {
    auto route = find_pursuit_path(9, 10, 1, 1, 7, 4);
    std::cout << "VCPD Pursuit Route (" << route.size() << " intersections): ";
    for (size_t i = 0; i < route.size(); ++i) {
        std::cout << "(" << route[i].first << "," << route[i].second << ")";
        if (i + 1 < route.size()) std::cout << " -> ";
    }
    std::cout << "\n";
    return 0;
}