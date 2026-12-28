---
title: "不要使用 rand()：C++ 随机数生成器指南"
date: 2022-10-01T15:40:47+08:00
lastmod: 2026-12-28T18:06:10+08:00
categories:
  - tech
tags:
  - OI
  - C++
math: true
---

> [!NOTE] 译者注
> 本文翻译自 [Don't use rand(): a guide to random number generators in C++](https://codeforces.com/blog/entry/61587)，作者 [neal](https://codeforces.com/profile/neal)
>
> 翻译许可：[![翻译许可](permission.png)](https://codeforces.com/blog/entry/61587?#comment-983153)
>
> 本文翻译工作开始于 2022 年秋，于 2026 年末在 AI 辅助下完成全文翻译。以下为正文内容

不要用 `rand()`。为什么？我们直接看一段代码。下面这段代码大约会输出什么值？

```cpp
#include <cstdlib>
#include <iostream>
using namespace std;

const int ITERATIONS = 1e7;

int main() {
    double sum = 0;

    for (int i = 0; i < ITERATIONS; i++)
        sum += rand() % 1000000;

    cout << "Average value: " << sum / ITERATIONS << '\n';
}
```

应该在 500,000 左右，对吧？事实证明这取决于编译器，而在 Codeforces 上它会输出 16382，差得离谱。[自己试试看](https://codeforces.com/contest/1025/customtest)。

### 发生了什么？

如果你查阅 [C++ 文档中关于 `rand()` 的说明](https://zh.cppreference.com/w/cpp/numeric/random/rand)，会看到它返回“一个介于 `0` 和 `RAND_MAX` 之间的伪随机整数值”。再点开 [`RAND_MAX`](https://zh.cppreference.com/w/cpp/numeric/random/RAND_MAX)，你会看到“该值取决于实现。标准保证它至少为 32767”。而在 Codeforces 的机器上，`RAND_MAX` 恰好就是 32767。这也太小了！

不过问题不止于此；`random_shuffle()` 同样使用了 `rand()`。回想一下，为了进行随机打乱，我们需要[生成最大到数组大小 \(n\) 的随机下标](https://en.wikipedia.org/wiki/Fisher%E2%80%93Yates_shuffle#The_modern_algorithm)。但如果 `rand()` 最大只能到 32767，那么对一个元素数量远大于此的数组调用 `random_shuffle()` 会发生什么？再看一段代码。你预期下面这段代码会输出什么？

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

const int N = 3000000;

double average_distance(const vector<int> &permutation) {
    double distance_sum = 0;

    for (int i = 0; i < N; i++)
        distance_sum += abs(permutation[i] - i);

    return distance_sum / N;
}

int main() {
    vector<int> permutation(N);

    for (int i = 0; i < N; i++)
        permutation[i] = i;

    random_shuffle(permutation.begin(), permutation.end());
    cout << average_distance(permutation) << '\n';
}
```

这段代码计算随机打乱后每个值移动的平均距离。稍微算一下就会发现，完全随机打乱下的答案应该是 \(\frac{N}{3}\) = 1,000,000。即使你不想算，也可以观察到答案介于 \(\frac{N}{2}\) = 1,500,000（下标 0 的平均距离）和 \(\frac{N}{4}\) = 750,000（下标 \(\frac{N}{2}\) 的平均距离）之间。

嗯，上面的代码又一次让人失望：它输出 64463。[自己试试](https://codeforces.com/contest/1025/customtest)。换句话说，`random_shuffle()` 平均只把每个元素移动了数组长度的 2%。根据我的测试，Codeforces 上 `random_shuffle()` 的实现与下面这段完全一致：

```cpp
    for (int i = 1; i < N; i++)
        swap(permutation[i], permutation[rand() % (i + 1)]);
```

所以自然，如果 `RAND_MAX` 远小于 \(N\)，这种打乱就会有问题。

不过 `rand()` 本身的质量问题不止是 `RAND_MAX` 太小；它通常实现为一个相对简单的[线性同余方法](https://zh.wikipedia.org/wiki/%E7%B7%9A%E6%80%A7%E5%90%8C%E9%A4%98%E6%96%B9%E6%B3%95)。在 Codeforces 的编译器上，它看起来是这样的：

```cpp
static long holdrand = 1L;

void srand(unsigned int seed) {
  holdrand = (long) seed;
}

int rand() {
  return (((holdrand = holdrand * 214013L + 2531011L) >> 16) & 0x7fff);
}
```

特别地，线性同余生成器（LCG）的低位具有极强的可预测性。第 \(k\) 位（从 \(k=0\) 的最低位开始）的周期至多为 \(2^{k+1}\)（即序列多久重复一次）。所以最低位的周期只有 **2**，次低位周期为 4，依此类推。这就是为什么上面的函数会丢弃最低的 16 位，结果最大也只有 32767。

### 有什么解决方案？

别担心，从 C++11 起，C++ 提供了**好得多**的随机数生成器。你只需要记住使用 `mt19937`，它包含在 `<random>` 头文件中。它使用一个基于素数 \(2^{19937}-1\) 的[梅森旋转算法](https://zh.wikipedia.org/wiki/%E6%A2%85%E6%A3%AE%E6%97%8B%E8%BD%AC%E7%AE%97%E6%B3%95)（Mersenne Twister），而这个数也恰好是它的周期。它的随机数质量比 `rand()` 高得多，速度也快得多（在 Custom Invocation 中用 `mt19937` 生成并累加 \(10^8\) 个数耗时 389 ms，而 `rand()` 需要 1170 ms）。它还会产生 0 到 \(2^{32}-1 = 4294967295\) 之间的完整 32 位无符号输出，而不是最高只有可怜的 32767。

要替代 `random_shuffle()`，现在可以调用 [`shuffle()`](https://zh.cppreference.com/w/cpp/algorithm/shuffle)，并把你的 `mt19937` 作为第三个参数传入；shuffle 算法会使用你提供的生成器进行打乱。

C++11 还提供了一些很好用的[分布](https://zh.cppreference.com/w/cpp/numeric/random)。`uniform_int_distribution` 能给你完全均匀的数，没有取模带来的偏差——也就是说，`rand() % 10000` 更可能给出 0 到 999 之间的数，而不是 9000 到 9999 之间的数，因为 32767 不是 10000 的整数倍。此外还有很多其他有趣的分布，包括 `normal_distribution` 和 `exponential_distribution`。

为了让你有更具体的概念，下面是一段使用了上述多种工具的代码。注意，这段代码用高精度时钟为随机数生成器设置种子。这对于避免专门针对你代码的 hack 很重要，因为使用固定种子意味着任何人都能确定你的随机数生成器会输出什么。更多细节参见[《随机化解法如何被 hack，以及如何让你的解法无法被 hack》](https://codeforces.com/blog/entry/61675)。

最后一点：如果你想要 64 位随机数，改用 `mt19937_64` 即可。

```cpp
#include <algorithm>
#include <chrono>
#include <iostream>
#include <random>
#include <vector>
using namespace std;

const int N = 3000000;

double average_distance(const vector<int> &permutation) {
    double distance_sum = 0;

    for (int i = 0; i < N; i++)
        distance_sum += abs(permutation[i] - i);

    return distance_sum / N;
}

int main() {
    mt19937 rng(chrono::steady_clock::now().time_since_epoch().count());
    vector<int> permutation(N);

    for (int i = 0; i < N; i++)
        permutation[i] = i;

    shuffle(permutation.begin(), permutation.end(), rng);
    cout << average_distance(permutation) << '\n';

    for (int i = 0; i < N; i++)
        permutation[i] = i;

    for (int i = 1; i < N; i++)
        swap(permutation[i], permutation[uniform_int_distribution<int>(0, i)(rng)]);

    cout << average_distance(permutation) << '\n';
}
```

两种打乱方式得到的平均距离都几乎正好是 \(10^6\)，正如我们最初预期的那样。

### 更多参考

本文部分受到 Stephan T. Lavavej 的演讲《rand() Considered Harmful》的启发：[https://channel9.msdn.com/Events/GoingNative/2013/rand-Considered-Harmful](https://channel9.msdn.com/Events/GoingNative/2013/rand-Considered-Harmful)

如果你想要更快、更高质量的随机数生成器，可以看看 [Sebastiano Vigna 的这个网站](http://xoshiro.di.unimi.it/)。