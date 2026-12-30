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
