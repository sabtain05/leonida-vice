#include <algorithm>
#include <cmath>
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
