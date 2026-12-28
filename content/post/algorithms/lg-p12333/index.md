---
title: "洛谷 P12333 n 方排序 题解"
date: 2025-04-26T11:20:00+08:00
lastmod: 2025-04-26T11:20:00+08:00
categories:
  - algorithms
tags:
  - OI
  - C++
  - 题解
math: true
---

## 思路
1. 先将原始数列升序排序，记为 $\{b_n\}$；
2. 通过从数列两端往中间比对直到 $a_i \not = b_i$，取出需要排序的区间左右端点 $l$ 和 $r$；
3. 在每一次变换时后左右端点进行放缩。

### 数据
考虑到该题数据很宽，可以不用考虑第三步的优化，直接在变换后暴力从头遍历，复杂度 $O(nq)$ 

### 细节
$\bmod$ 优先级高于 $+$，故在处理时代码应为：
```cpp
t = (t - 1 + lastans) % n + 1;
```

## 代码
```cpp
#include <iostream>
#include <algorithm>
using namespace std;
const int MAXN = 1e4;
int a[MAXN], b[MAXN];
int n, q;
int lastans;
int main() {
    cin >> n >> q;
    for(int i = 1; i <= n; i++) {
        cin >> a[i];
        b[i] = a[i];
    }
    sort(b + 1, b + n + 1);
    int l, r;
    int x, y;
    while(q--){
        cin >> x >> y;
        x = (x - 1 + lastans) % n + 1;
        y = (y - 1 + lastans) % n + 1;
        swap(a[x], a[y]);
        for(int i = 1; i <= n; i++) {
            l = i;
            if(a[i] != b[i])
                break;
        }
        for(int i = n; i >= 1; i--) {
            r = i;
            if(a[i] != b[i])
                break;
        }
        lastans = (r - l + 1) * (r - l + 1);
        cout << lastans << endl;
    }
    return 0;
}
```