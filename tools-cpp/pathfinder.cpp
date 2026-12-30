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
