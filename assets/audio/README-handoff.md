# 《故人刀》P0 战斗音效交付说明

制作：音频助手，2026-12-03（Asia/Shanghai）。全部为原创物理建模 / 模态合成，无外部采样、无商业音效库、无版权曲目。

## 接入注意（必须由程序处理）

这些文件放在 `assets/audio/<name>.ogg` 后，**当前游戏不会自动播放**。

`js/core.js` 的 `A.play(name)` 会先查 `A.buffers[name]`，查不到就回退到临时合成蜂鸣。但代码里还没有把本目录的 ogg 加载进 `A.buffers`。需要程序同事在不改玩法的前提下补一行加载，例如读取 `assets/audio/<name>.ogg` 并 `decodeAudioData` 后写入 `A.buffers`。音频侧按约束没有改 `core.js` 或任何游戏代码。

BGM 不在本轮范围；BGM 用 `new Audio()` 加载，不走 `A.buffers`。

## 技术规格（8 条相同）

- 格式：Ogg Vorbis（`-q 8`，约 256 kbps）
- 采样率：48 kHz
- 声道：轻立体声（主体居中，略有宽度，单声道兼容）
- 风格：夜色武侠；金属、风、低冲击。无日本和风乐器。

## 文件清单

| 文件 | 时长 | 峰值 (Pk) | 整体 RMS | 最响 20ms | 何时播放 |
|---|---:|---:|---:|---:|---|
| `swing.ogg` | 0.220 s | −8.8 dBFS | −22.8 dBFS | −17.3 dBFS | 玩家出刀；敌人近战出手 |
| `hit.ogg` | 0.260 s | −3.0 dBFS | −22.9 dBFS | −12.6 dBFS | 命中敌人（非暴击） |
| `crit.ogg` | 0.400 s | −3.0 dBFS | −22.5 dBFS | −11.4 dBFS | 暴击命中 |
| `block.ogg` | 0.230 s | −3.2 dBFS | −23.2 dBFS | −12.9 dBFS | 玩家格挡，或敌人格挡玩家 |
| `parry.ogg` | 0.500 s | −4.0 dBFS | −21.3 dBFS | −12.1 dBFS | 完美弹反 |
| `dodge.ogg` | 0.260 s | −11.5 dBFS | −23.5 dBFS | −18.9 dBFS | 玩家闪身 |
| `hurt.ogg` | 0.300 s | −4.5 dBFS | −23.6 dBFS | −13.4 dBFS | 玩家受击（闷击 + 短气声，无惨叫） |
| `die.ogg` | 0.880 s | −7.0 dBFS | −25.9 dBFS | −12.8 dBFS | 敌人死亡或玩家倒下（暂共用） |

命中类（hit / crit / block / parry / hurt）峰值与短时响度大致统一；swing / dodge 明显更轻，避免盖过刀击。以 120 ms 间隔连播 6 次 `hit` 时峰值仍约 −3 dBFS，尾音不会叠炸。

## 自检结论

1. **明显高于《雾笛》程序合成蜂鸣。** 《雾笛》（`/workspace/foghorn`）与当前游戏回退音都是振荡器 + 滤波噪声（方波 / 锯齿 / 三角、短噪声）。本轮用刀身模态（自由梁非谐和分音）、接触力激励、双刀高频微差造成的金属闪烁、自制小空间脉冲响应卷积，以及入肉 / 衣袂 / 气声分层。刀击有金属起音和 2–6 kHz 余响层次，不是单音下滑的玩具蜂鸣。
2. **起音够快，适合战斗反馈。** hit / crit / block / parry / hurt 的峰值出现在约 1–3 ms；swing / dodge 在约 25–60 ms 形成破风。
3. **连播安全。** 命中声主体在前 30–80 ms，弹反余响有深度但不拖泥带水；没有毛刺式全频点击，高频有收。
4. **听感职责分开。** hit 短而利；crit 更重、余响更长；block 两刀相撞、收得快；parry 有金属振鸣和空间；hurt 偏闷、无金属亮片；die 是「一顿 + 倒地」两段，不是惨叫。

工作过程中的草稿、对照谱和合成脚本在 `/workspace/guren-dao-sfx-p0/`，不作为交付物。


---

# 第二批交付：9 首 BGM + 首领技能 / 武学 / 变体 / UI 音效

制作：音频助手，2026-12-03（Asia/Shanghai）。上面 P0 部分保持不变，8 个 P0 文件一字节未动（已逐一核对 md5）。上面写的「BGM 不在本轮范围」只针对 P0 那一轮；BGM 已在本批补齐，见下文。
本批全部用 numpy/scipy 自写合成器做成：加法合成弹拨（古筝 / 琵琶质感）、波表弓弦（二胡 / 大提琴质感）、合成大鼓、堂鼓、梆子、镲、锣、钟，以及风声、水声和自制混响。**没有使用任何 SoundFont、采样、商业音效库或版权曲目**，也没有日本乐器（尺八、三味线、太鼓、扁鼓）。

## 程序接入（少爷需要改）

### BGM（`new Audio(path)`，`loop = true`）
`js/core.js` 的 `A.playBgm` 用 `new Audio(m.file)` 播放并设 `loop=true`，所以只需改 `js/assets.js` 里 `MANIFEST.bgm` 的路径：

| 旧 key | 新文件 |
|---|---|
| `bgm_title` | `assets/audio/bgm_biaoti.ogg` |
| `bgm_town` | `assets/audio/bgm_qingshizhen.ogg` |
| `bgm_road` | `assets/audio/bgm_guandao.ogg` |
| `bgm_shrine` | `assets/audio/bgm_jiuci.ogg` |
| `bgm_fort` | `assets/audio/bgm_heifengzhai.ogg` |
| `bgm_ferry` | `assets/audio/bgm_dukou.ogg` |
| `bgm_boss` | `assets/audio/bgm_shouling.ogg` |
| `bgm_ending` | `assets/audio/bgm_jieju.ogg`（**不循环**：建议对这一首设 `loop=false`，或在 `ended` 后停住） |
| （新增，例如 `bgm_battle`） | `assets/audio/bgm_zhandou.ogg`：普通战斗。现有 MANIFEST 和代码里**没有**普通战斗 BGM 的 key，也没有调用点，需要新增 key 和切换逻辑 |

- 每首只交一份，没有重复内容。
- 循环点在文件首尾，首尾已做无缝衔接。但 HTMLAudio 的 `loop` 在部分浏览器（尤其是 Safari 和部分移动端）回绕时可能有几十毫秒空隙，这是解码器行为，不是文件问题。如果要绝对无缝，可改用 Web Audio：`AudioBufferSourceNode.loop = true`。
- BGM 为 44.1 kHz 立体声；SFX 为 48 kHz。浏览器会自动重采样，不需要处理。

### SFX（走 `A.buffers`）
P0 的 8 个已接入。`A.loadSfx` 目前只加载那 8 个名字，新文件要加进同一个加载列表：
`skill, qi, arrow, sfx_shouling_xuli, sfx_shouling_luodi, sfx_shouling_chongfeng, sfx_shouling_jieduan, sfx_shouling_zhaohuan, sfx_shouling_shunyi, sfx_shouling_qibo, sfx_shouling_feibiao, sfx_daoji_b, sfx_huidao_b, sfx_shanshen_b, ui, deny, pickup, level, quest`
- `skill / qi / arrow / ui / deny / pickup / level / quest` 用的是原 key，现有 `A.play('skill')` 这类调用加载后即生效。
- 变体（`_b`）：建议在播放 `hit / swing / dodge` 时随机二选一，例如 `A.play(Math.random()<.5?'hit':'sfx_daoji_b')`。
- 首领技能音效需要在战斗代码对应位置新增 `A.play(...)`，见下表「何时播放」。

## BGM 清单（Ogg Vorbis q6，44.1 kHz 立体声）

**2026-12-03 15:50（Asia/Shanghai）响度拉齐（ITU BS.1770 / EBU R128）**：只做整体增益，没有限幅或压缩，时长和循环点逐样本不变。目标：场景曲和普通战斗曲 −20.0 LUFS，首领战 −19.0 LUFS（+1 LU），结局 −20.5 LUFS。拉齐后真峰值 −4.8 至 −6.3 dBTP。
下表「峰值 / 真峰」和「积分响度」两列是**拉齐前**的数值；拉齐后的数值见表后「响度拉齐结果」。

拉齐前：RMS ≈ −19.0 dBFS，峰值 ≤ −1.6 dBFS（4× 过采样真峰值）。听感响度低于 SFX 命中峰值。

| 文件 | 时长 | 场景 / 何时播放 | 循环 | 调式 / 速度 | 主要音色 | 峰值 / 真峰 | 积分响度 | 动态（1 s RMS 范围） |
|---|---:|---|---|---|---|---|---|---|
| `bgm_biaoti.ogg` | 87.273 s | 标题画面 | 是 | D 羽（小调五声），66 BPM，24 小节 | 垫音、古筝分解和弦与主题、二胡主题 A/B、大提琴、琵琶应答、轻大鼓、第 16 小节锣、风 | −1.71 / −1.68 | −16.2 LUFS | 7.3 dB |
| `bgm_qingshizhen.ogg` | 68.571 s | 青石镇 | 是 | G 宫（大调五声），84 BPM，24 小节 | 古筝领奏、琵琶和弦、拨弦低音、梆子、堂鼓、二胡主题 B、琵琶轮指 | −1.92 / −1.80 | −15.7 | 4.4 dB |
| `bgm_guandao.ogg` | 80.000 s | 官道 | 是 | E 小调，96 BPM，32 小节 | 琵琶奔马型固定音型、大鼓 / 堂鼓、大提琴、二胡主题，间奏古筝主题，风 | −2.04 / −2.02 | −16.6 | 6.8 dB |
| `bgm_jiuci.ogg` | 80.000 s | 旧祠 | 是 | C# 小调持续音上加 D（♭2）张力，60 BPM，20 小节 | 暗垫音、大提琴持续音、铜钟、古筝泛音、木鱼式敲击、二胡主题扩大、强风、长混响 | −2.67 / −2.67 | −16.5 | 5.3 dB |
| `bgm_heifengzhai.ogg` | 76.800 s | 黑风寨 | 是 | F 弗里几亚（♭G），100 BPM，32 小节 | 低音断奏固定音型、重大鼓、堂鼓滚奏、二胡威胁动机、大提琴主题、镲、锣、风 | −2.46 / −2.44 | −17.2 | 5.1 dB |
| `bgm_dukou.ogg` | 80.000 s | 渡口 | 是 | B 小调，72 BPM，24 小节 | 古筝流水分解、垫音、水声 + 风、二胡主题、琵琶轮指主题 B、轻心跳鼓、泛音 | −1.61 / −1.61 | −16.0 | 8.3 dB |
| `bgm_zhandou.ogg` | 72.727 s | 普通战斗（需新增 key） | 是 | A 小调，132 BPM，40 小节 | 琵琶十六分固定音型（3+3+2 重音）、断奏和弦、大鼓 / 堂鼓 / 梆子推进、镲、二胡主题，间奏大提琴主题 | −1.89 / −1.88 | −16.9 | 4.6 dB |
| `bgm_shouling.ogg` | 80.000 s | 首领战（`bgm_boss`），比普通战斗更重更紧 | 是 | D 弗里几亚（♭E），144 BPM，48 小节 | 断奏十六分 riff、双大鼓 + 十六分堂鼓、每 16 小节一锣、镲、♭E 不协和垫音、大提琴 / 二胡主题扩大、琵琶轮指 | −2.95 / −2.94 | −17.1 | 6.7 dB |
| `bgm_jieju.ogg` | 95.612 s | 结局 | **否**（单次播放，自然收尾） | E 小调转 G 宫，70 BPM 渐慢到 46，25 小节 | 古筝独奏主题 → 二胡主题 → 转 G 大调二胡主题 B → Gadd9 琶音 + 钟，约 7 s 自然混响尾 | −1.76 / −1.68 | −15.7 | 10.2 dB |

### 响度拉齐结果（当前交付文件）
| 文件 | 拉齐前 LUFS | 拉齐后 LUFS | 增益 | 拉齐后真峰 | 前 1 s RMS | 后 1 s RMS |
|---|---:|---:|---:|---:|---:|---:|
| bgm_biaoti | −16.23 | −19.99 | −3.76 dB | −5.52 dBTP | −24.9 | −23.4 |
| bgm_qingshizhen | −15.69 | −19.97 | −4.29 dB | −6.04 | −24.2 | −23.4 |
| bgm_guandao | −16.72 | −20.00 | −3.28 dB | −5.28 | −23.7 | −30.2 |
| bgm_jiuci | −16.59 | −20.01 | −3.42 dB | −6.13 | −22.9 | −24.1 |
| bgm_heifengzhai | −17.35 | −19.99 | −2.64 dB | −5.18 | −23.8 | −23.2 |
| bgm_dukou | −15.93 | −20.00 | −4.07 dB | −5.83 | −25.8 | −22.6 |
| bgm_zhandou | −16.86 | −20.01 | −3.14 dB | −4.82 | −23.5 | −21.0 |
| bgm_shouling | −17.03 | −19.00 | −1.97 dB | −4.84 | −22.5 | −19.1 |
| bgm_jieju | −15.76 | −20.50 | −4.73 dB | −6.25 | −27.3 | −46.8（自然收尾） |

拉齐前的原文件备份在 `/workspace/guren-dao-sfx-p0/bgm/backup_pre_lufs/`（不在交付目录）。

全部曲目共用一个五声主导动机（标题曲主题），按场景变调、变速、变配器出现，保证整体统一。

**BGM 自检**
- 无缝循环：每首按整小节长度渲染，并多渲 7 s 尾音（混响和延音），再把尾音叠回开头，所以回绕点上的混响尾是连续的；环境声（风、水）用等功率交叉淡化接缝；压缩和限幅按循环方式处理。实测接缝处的高频能量比和样本跳变都在曲内各小节强拍的正常范围内（例如 zhandou 接缝跳变 0.065，曲内强拍中位数 0.061），没有数字爆音。
- 调性：色度分析和设计调式一致。
- 响度（拉齐后）：场景曲和普通战斗曲 −20.0 ±0.03 LUFS，首领战 −19.0，结局 −20.5；真峰全部 ≤ −4.8 dBTP。

## SFX 清单（Ogg Vorbis q8，48 kHz 轻立体声）

「最响 20 ms」= 最响 20 ms 窗口的 RMS，代表冲击感响度；P0 命中类约 −11 至 −13。

### 武学 / 内力 / 放箭（原 key）
| 文件 | 时长 | 峰值 | 最响 20 ms | 何时播放 | 内容 |
|---|---:|---:|---:|---|---|
| `skill.ogg` | 0.55 s | −4.5 | −12.9 | 释放武学 / 技能 | 上扬风旋 + 刀身鸣响（约 0.30 s 处金属亮点） |
| `qi.ogg` | 0.75 s | −5.8 | −12.1 | 内力 / 气劲爆发 | 低频气浪下扫 + 风压 |
| `arrow.ogg` | 0.32 s | −6.9 | −14.6 | 放箭（敌方弓手出箭） | 弓弦弹响 + 破风，偏轻 |

### 首领技能（新增，需加 `A.play` 调用点）
依据 `js/data_db.js` 中 4 位首领的招式：刀疤（arc×3、dash、circle、summon）、雷九（arc、circle、proj wave、jump、summon）、柳三娘（line×3、fan 飞镖×5、dash 连段、blink）、秦守拙（arc×3、proj wave、dash、circle、fan wave、dash 连段、summon heiyi）。

| 文件 | 时长 | 峰值 | 最响 20 ms | 何时播放 |
|---|---:|---:|---:|---|
| `sfx_shouling_xuli.ogg` | 0.95 s | −5.9 | −13.6 | 首领重击 / 大招**蓄力起手**（预警开始时播放；声音在约 0.88 s 推到最满，正好接出招） |
| `sfx_shouling_luodi.ogg` | 1.20 s | −6.1 | −11.2 | 落地震击：雷九 `jump` 落地、各首领 `circle` 范围技**判定生效那一刻** |
| `sfx_shouling_chongfeng.ogg` | 0.65 s | −5.1 | −12.8 | 首领 `dash` 冲锋起步（连段冲锋可每段播一次，或只播第一段） |
| `sfx_shouling_jieduan.ogg` | 2.20 s | −3.9 | −11.4 | 首领**进入第二阶段**（`combat.js` 约 139–140 行阶段切换处）：吸气式上扬 + 锣 + 大鼓 |
| `sfx_shouling_zhaohuan.ogg` | 1.30 s | −6.3 | −12.4 | `summon` 召唤小怪（刀疤、雷九、秦守拙召黑衣人）：三声战鼓 + 镲 |
| `sfx_shouling_shunyi.ogg` | 0.45 s | −5.7 | −14.1 | 柳三娘 `blink` 瞬移（消失时播放） |
| `sfx_shouling_qibo.ogg` | 0.70 s | −4.8 | −12.9 | `proj 'wave'` 刀气波发出：雷九、秦守拙（含 fan wave） |
| `sfx_shouling_feibiao.ogg` | 0.50 s | −5.4 | −14.6 | 柳三娘 `fan` 扇形飞镖 ×5 齐发（每次齐发播一次，不要每枚播） |

### 变体（新增，可与原版随机交替）
| 文件 | 对应原版 | 时长 | 峰值 | 最响 20 ms | 差异 |
|---|---|---:|---:|---:|---|
| `sfx_daoji_b.ogg` | `hit` | 0.25 s | −3.2 | −12.4 | 刀身音高更高、余响更短更脆 |
| `sfx_huidao_b.ogg` | `swing` | 0.21 s | −9.5 | −17.3 | 破风更低更快，包络不同 |
| `sfx_shanshen_b.ogg` | `dodge` | 0.25 s | −11.1 | −19.1 | 衣袂声更多，带落脚声 |

响度与原版对齐（P0 hit 约 −12.6，swing −17.3，dodge −18.9）。和原版的频谱距离约 1.9–3.0 dB（P0 中 hit 与 crit 之间约 3.4 dB）：听得出是同一类声音，但不是同一个。
**受击变体 `sfx_shouji_b` 没有交付**：它和原 `hurt` 的频谱距离只有 1.9 dB，包络几乎一样，达不到「明显不同」。

### UI（原 key）
| 文件 | 时长 | 峰值 | 最响 20 ms | 何时播放 | 内容 |
|---|---:|---:|---:|---|---|
| `ui.ogg` | 0.16 s | −14.2 | −23.1 | 菜单点击 / 切换 | 琵琶高音轻拨 |
| `deny.ogg` | 0.22 s | −10.7 | −20.4 | 操作无效 / 不可用 | 低音闷拨下行两音（半音） |
| `pickup.ogg` | 0.42 s | −9.8 | −17.7 | 拾取物品 | 古筝两音上行（纯五度） |
| `level.ogg` | 1.35 s | −8.0 | −16.1 | 升级 | D 宫五声上行琶音 + 钟 |
| `quest.ogg` | 1.00 s | −7.8 | −16.1 | 接到 / 完成任务 | 古筝三音 + 轻大鼓 |

UI 类刻意比战斗音效轻 4–10 dB。

**SFX 自检**
- 所有峰值 ≤ −3.2 dBFS。命中级（luodi、jieduan、zhaohuan、qi）最响 20 ms 在 −11 至 −12.4，与 P0 命中类一致；技能和预警类略轻；UI 最轻。
- 高频瞬态扫描：除设计中的起音外，没有数字爆音。曾发现蓄力上扬分块滤波造成的周期咔哒，已改为重叠相加修复。
- 本批质量核查靠频谱图、波形、响度和瞬态测量完成。制作工具无法真人试听，建议少爷接入后在游戏里过一遍。

合成脚本与草稿：`/workspace/guren-dao-sfx-p0/bgm/src/`（BGM）、`/workspace/guren-dao-sfx-p0/src/sfx2.py`（本批 SFX），不作为交付物。
