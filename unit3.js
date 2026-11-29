/* ===== Unit 3: Embedded Storage (Text book ch. 4). Edit freely. ===== */
window.DATA.units.push({
id:'u3', title:'Unit 3 · Embedded Storage', color:'#2f6fbb',
topics:[
{id:'u3-flashmap',title:'Flash Map',html:`
<div class="note def"><b>Definition:</b> The division (partitioning) of the flash into regions is called the <mark>flash map</mark>. It is a memory map that fixes how the flash is partitioned for storing data and how each partition will be accessed.</div>
<p>Traditionally embedded systems used ROM for read-only code and NVRAM for read-write data. Flash is now preferred: high density, non-volatile and low cost. On embedded Linux, flash stores the <b>boot loader</b>, the <b>OS image</b>, <b>applications and libraries</b>, and <b>read-write configuration files</b>.</p>
<h4>Design issues when freezing a flash map</h4>
<ul><li><b>Partitioning:</b> a single partition for OS, applications and read-write files risks corrupting everything. Keep read-only and read-write data in separate partitions; fix sizes and never exceed them.</li>
<li><b>Access method:</b> boot loader = raw partition, no file system (some sectors hold boot-loader configuration, the rest boot code). Linux data partitions = file system, chosen carefully.</li>
<li><b>Upgrades:</b> read-only partitions are upgraded on a running system; read-write data needs no backup/restore if kept in its own partition.</li></ul>
<svg viewBox="0 0 460 250" role="img" aria-label="Flash map of a 4 MB flash"><rect class="b" x="60" y="10" width="260" height="40"/><text x="75" y="35">Raw partition – boot loader</text><text x="335" y="35">256 K</text>
<rect class="h" x="60" y="50" width="260" height="50"/><text x="75" y="80">Raw partition – kernel</text><text x="335" y="80">640 K</text>
<rect class="b" x="60" y="100" width="260" height="70"/><text x="75" y="140">CRAMFS partition – RO data</text><text x="335" y="140">2 M</text>
<rect class="h" x="60" y="170" width="260" height="60"/><text x="75" y="205">JFFS2 partition – RW data</text><text x="335" y="205">1.2 M</text><text x="60" y="246">Figure: flash map for a 4 MB flash</text></svg>
<div class="exam"><b>How to write this in the exam:</b> Definition → what flash stores (4 points) → 3 design issues with one line each → draw the 4 MB map with sizes → one-line conclusion.</div>`},

{id:'u3-mtd',title:'MTD – Memory Technology Device',html:`
<div class="note def"><b>MTD</b> is a Linux subsystem for handling on-board storage (flash) devices.</div>
<table><tr><th>Normal storage (hard disk)</th><th>Flash device</th></tr>
<tr><td>Small sectors (512 B)</td><td>Large sectors (about 64 K)</td></tr>
<tr><td>No erase before write</td><td>Sector must be erased before it is written</td></tr>
<tr><td>No wear-levelling needed</td><td>Limited erase cycles, so writes must be spread over sectors (<mark>wear levelling</mark>)</td></tr>
<tr><td>Normal file systems work through the buffer cache</td><td>Normal file systems cannot sit directly on flash</td></tr></table>
<p><b>Why MTD?</b> The older method used the <b>FTL</b> (Flash Translation Layer) to emulate a block device so regular file systems would work, but new file systems and drivers were cumbersome to fit. MTD's idea: treat memory devices as memory devices, not disks. MTD does not add a new driver type; it exports each device as both a <b>character</b> device (direct open/read/write/ioctl) and a <b>block</b> device (to mount a regular file system).</p>
<div class="note tip"><b>Tip:</b> MTD has two parts: drivers and applications. It became part of the 2.4 mainstream kernel.</div>`},

{id:'u3-nornand',title:'NOR vs NAND Flash',html:`
<p>NOR was introduced by Intel (popular in embedded; CFI and non-CFI variants). NAND was introduced by Toshiba (bulk storage such as media players and cameras).</p>
<table><tr><th>Feature</th><th>NOR</th><th>NAND</th></tr>
<tr><td>Data access</td><td>Random, like SRAM</td><td>Blocks → pages; page = data + out-of-band (ECC, bad-block info). Read/write by page, erase by block</td></tr>
<tr><td>Interface</td><td>Like SRAM on processor address/data bus</td><td>Via 8 I/O lines (data + command)</td></tr>
<tr><td>Code execution</td><td>Directly executable (XIP)</td><td>Must be copied to RAM first</td></tr>
<tr><td>Performance</td><td>Slow erase, slow write, fast read</td><td>Fast erase, fast write, fast read</td></tr>
<tr><td>Bad blocks</td><td>Not expected</td><td>Expected; marked at factory; ECC/EDC needed</td></tr>
<tr><td>Usage</td><td>Boot loader, code; expensive, lower density</td><td>Storage (set-top box, MP3); cheap, dense</td></tr>
<tr><td>Life span</td><td>about 100,000 erase cycles</td><td>about 10<sup>6</sup> erase cycles</td></tr></table>
<div class="note imp"><b>Basics:</b> Erase sets all bits to 1; write converts 1 → 0. A bit already 0 cannot be rewritten until its block is erased.</div>
<div class="exam"><b>How to write:</b> Tabulate on 6–8 parameters (access, interface, execution, speed, bad blocks, usage, life). Add the erase/write note.</div>`},

{id:'u3-disks',title:'Flash Disks',html:`
<ul><li><b>ATA-based:</b> uses the standard disk interface, so it appears as an IDE disk (e.g. CompactFlash). A controller on the same silicon does FTL and the disk protocol. Pro: software compatibility. Con: costlier (done in hardware). Driver is in <code>drivers/ide</code>.</li>
<li><b>Linear flash disk:</b> NAND-based with a boot ROM (BIOS extension), thin controller with error correction, and TrueFFS software for FTL emulation. Bootable, cheaper than CompactFlash, accessed like memory, so Linux drives it under the MTD model.</li></ul>`},

{id:'u3-arch',title:'MTD Architecture',html:`
<p>Components: <b>MTD core</b> (interface between low-level drivers and applications; implements character and block modes), <b>low-level flash drivers</b> (NOR and NAND), <b>flash BSP / mapping driver</b> (how the flash is wired on the board), and <b>MTD applications</b> (JFFS2, NFTL, or user-space upgrade manager).</p>
<svg viewBox="0 0 520 330" role="img" aria-label="MTD architecture"><rect class="b" x="150" y="5" width="220" height="30"/><text x="205" y="25">User-space applications</text>
<rect class="b" x="40" y="55" width="190" height="30"/><text x="60" y="75">Regular fs (cramfs)</text><rect class="b" x="290" y="55" width="190" height="30"/><text x="305" y="75">MTD apps (JFFS2, NFTL)</text>
<rect class="h" x="40" y="110" width="440" height="60"/><text x="230" y="128">MTD core</text><text x="55" y="155">block device</text><text x="210" y="155">char device</text><text x="360" y="155">raw MTD access</text>
<rect class="b" x="40" y="200" width="200" height="75"/><text x="95" y="218">Flash drivers</text><text x="50" y="238">read/write, erase, lock/unlock</text><text x="50" y="256">sync, suspend/resume, ecc, oob</text>
<rect class="b" x="280" y="200" width="200" height="75"/><text x="340" y="218">Flash BSP</text><text x="290" y="240">map file + I/O routines</text><text x="290" y="258">probe, add_device, partition</text>
<rect class="b" x="40" y="298" width="440" height="28"/><text x="210" y="317">Hardware (flash + board)</text>
<line x1="260" y1="35" x2="260" y2="110"/><line x1="135" y1="85" x2="135" y2="110"/><line x1="385" y1="85" x2="385" y2="110"/><line x1="140" y1="170" x2="140" y2="200"/><line x1="380" y1="170" x2="380" y2="200"/><line x1="260" y1="275" x2="260" y2="298"/></svg>
<h4>mtd_info</h4><p>The heart of MTD (<code>include/linux/mtd/mtd.h</code>). A driver fills it with pointers to erase, read, write etc. The list is kept in <code>mtd_table[]</code>.</p>
<h4>Functions exported to the MTD core</h4>
<ul><li>Common: <code>read()/write()</code>, <code>erase()</code>, <code>lock()/unlock()</code> (write/erase protect; ioctls MEMLOCK/MEMUNLOCK), <code>sync()</code> (on close, leaves flash safe), <code>suspend()/resume()</code> (only with CONFIG_PM).</li>
<li>NAND only: <code>read_ecc()/write_ecc()</code> (data plus ECC buffer) and <code>read_oob()/write_oob()</code> (8/16-byte spare area per 256/512-byte page holding ECC, bad-block info).</li></ul>
<div class="exam"><b>How to write:</b> 4 components (1 line each) → diagram → mtd_info → function list → conclusion. The diagram carries most marks.</div>`},

{id:'u3-nordrv',title:'Sample MTD Driver for NOR Flash',html:`
<p>Assumptions: one erase region (equal sector size), 4-byte bus width, no lock/unlock/suspend/resume. User supplies <code>DUMMY_FLASH_ERASE_SIZE</code>, <code>DUMMY_FLASH_SIZE</code>, <code>PROBE_FLASH()</code>, <code>WRITE_FLASH_ONE_WORD</code>, <code>ERASE_FLASH_SECTOR</code>, <code>DUMMY_FLASH_ERASE_TIME</code>.</p>
<p>The key field is <code>.probe</code> of <code>struct mtd_chip_driver</code>; it runs when the mapping driver calls <code>do_map_probe()</code>. The driver is registered with <code>register_mtd_chip_driver()</code> in <code>module_init</code> and removed with <code>unregister_mtd_chip_driver()</code>.</p>
<h4>Probe function (pseudocode)</h4>
<pre>dummy_probe(map):
  mtd  = kmalloc(mtd_info);  priv = kmalloc(dummy_private_info)
  if (!priv) return NULL;   memset(priv, 0)
  priv->number_of_chips = PROBE_FLASH(map)
  if (number_of_chips == 0) { kfree(mtd); return NULL }
  mtd->erasesize = DUMMY_FLASH_ERASE_SIZE
  mtd->size      = number_of_chips * DUMMY_FLASH_SIZE
  priv->chipshift = log2(mtd->size)
  mtd->type = MTD_NORFLASH;  mtd->name = "DUMMY"
  mtd->erase/read/write/sync = dummy_flash_*
  allocate priv->chips[number_of_chips]
  for each chip i:
      start = DUMMY_FLASH_SIZE * i;  state = FL_READY
      init waitqueue + spinlock;  erase_time = DUMMY_FLASH_ERASE_TIME
  map->fldrv = &amp;dummy_chipdrv;  map->fldrv_priv = priv
  return mtd</pre>
<ul><li><b>read:</b> <code>dummy_flash_read()</code> may span chips, so it calls <code>..._read_one_chip()</code>.</li>
<li><b>write:</b> buffers unaligned starts; calls <code>..._write_oneword()</code> for 32-bit aligned words.</li>
<li><b>erase:</b> address must be sector aligned and length a multiple of sector size; sleeps <code>DUMMY_FLASH_ERASE_TIME</code> jiffies per sector; sets <code>MTD_ERASE_DONE</code> then runs callbacks.</li>
<li><b>sync:</b> waits until all chips are unused. <b>destroy:</b> frees chip data on module unload.</li></ul>
<div class="note warn"><b>Why wait queue + mutex?</b> They prevent concurrent access to the flash (races on SMP or with preemption).</div>`},

{id:'u3-mapdrv',title:'Flash-Mapping Drivers, Partitioning & Concatenation',html:`
<p>Two jobs: create and fill <code>mtd_info</code>, then register it with the MTD core. For NOR the board-specific <code>map_info</code> (physical address, size, bus width, access routines) lives in <code>drivers/mtd/maps</code>; <code>do_map_probe()</code> returns the filled <code>mtd_info</code>.</p>
<h4>NAND mapping driver steps</h4>
<ol><li>Allocate <code>mtd_info</code>. 2. Allocate and fill <code>nand_chip</code>. 3. Point <code>mtd_info->priv</code> to it. 4. Call <code>nand_scan()</code>. 5. Register with MTD core.</li></ol>
<p>NAND pins: CE (chip enable), WE (write enable), RE (read enable), CLE/ALE (command/address latch), WP (write protect), RB (ready/busy), IO (data).</p>
<h4>Registration</h4>
<p><code>add_mtd_device()</code> adds a device to <code>mtd_table[]</code>. Usually you <b>partition</b> instead (e.g. 4 MB → 1 MB + 3 MB); each partition gets its own slot but shares access functions. <b>Concatenation</b> merges several devices into one virtual device so a single file system can span chips (e.g. 4 MB + 2 MB → 6 MB).</p>
<div class="note imp"><b>Sample:</b> boot flash at 0xBFC00000 (4 MB) is split into a 64 K BOOT partition and a JFFS2 partition; the latter is concatenated with the second flash at 0xBF000000 and registered with <code>add_mtd_device()</code>.</div>`},

{id:'u3-chrblk',title:'MTD Block and Character Devices',html:`
<table><tr><th></th><th>Character</th><th>Block</th></tr><tr><td>Major</td><td>90</td><td>31</td></tr><tr><td>Nodes</td><td>/dev/mtd0, /dev/mtdr0, /dev/mtd1 …</td><td>/dev/mtdblock*</td></tr><tr><td>Minors</td><td>Even = read-write, odd = read-only</td><td>Up to 16</td></tr><tr><td>Use</td><td>Direct access, ioctls</td><td>Mount file systems</td></tr></table>
<p>ioctls: <code>MEMGETREGIONCOUNT</code>, <code>MEMGETREGIONINFO</code>, <code>MEMERASE</code>, <code>MEMWRITEOOB/MEMREADOOB</code>, <code>MEMLOCK/MEMUNLOCK</code>.</p>`},

{id:'u3-utils',title:'MTD Utils Package',html:`
<p>Host-based tools (e.g. create JFFS2 images) and target tools (need cross-compiling).</p>
<ul><li><code>erase</code>, <code>eraseall</code> – erase blocks / whole device</li><li><code>nftl_format</code>, <code>nftldump</code>, <code>ftl_format</code> – NFTL / FTL partitions</li><li><code>doc_loadbios</code>, <code>doc_loadipl</code> – disk-on-chip firmware</li><li><code>nanddump</code>, <code>nandtest</code>, <code>nandwrite</code> – NAND dump, test, write image</li><li><code>mkfs.jffs</code>, <code>mkfs.jffs2</code> – build images from a directory tree</li><li><code>lock</code>, <code>unlock</code> – sector locking</li><li><code>mtd_debug</code> – info, read, write, erase</li></ul>`},

{id:'u3-fs',title:'Embedded File Systems',html:`
<p>Two families: <b>flash-based</b> (CRAMFS, JFFS/JFFS2) and <b>memory-based</b> (ramdisk, RAMFS), plus network (NFS) and logical (PROC).</p>
<ul><li><b>Ramdisk / initrd:</b> Linux emulates a disk in memory; used as root file system when no storage device exists. The ramdisk image is built on the host, packed with the kernel (<code>.initrd</code> ELF section) and the boot loader loads both.</li>
<li><b>RAMFS:</b> for files not needed across reboots (e.g. /tmp). Saves flash writes; no fixed size, grows and shrinks.</li>
<li><b>CRAMFS:</b> read-only, high-compression (zlib per 4 KB page), regular file system via buffer cache so MTD block mode is required. Image made with <code>mkcramfs</code>.</li>
<li><b>JFFS:</b> log-structured, no compression. Each log has file id, version, metadata (timestamp), data and size, offset.</li>
<li><b>JFFS2:</b> compression (zlib, rubin). Erase blocks in three lists: <i>clean</i>, <i>dirty</i>, <i>free</i>. Garbage-collection thread: 99 of 100 times picks a dirty block, 1 of 100 a clean block (wear levelling). Reserves five blocks.</li>
<li><b>NFS:</b> mount root over the network (EXT2/3 on a desktop); avoids flash wear while debugging. Needs <code>CONFIG_NFS_FS</code>, <code>CONFIG_ROOT_NFS</code>, network auto-config (BOOTP/RARP/DHCP).</li>
<li><b>PROC:</b> logical file system exporting kernel info at <code>/proc</code>, created on the fly, uses RAM; read-only (process status) or read-write (e.g. TCP keep-alive).</li></ul>
<div class="note tip"><b>Mnemonic:</b> C-R-O (CRAMFS = Read-Only), J-W (JFFS2 = Writable).</div>`},

{id:'u3-opt',title:'Optimizing Storage Space',html:`
<ul><li><b>Kernel:</b> remove unwanted code; compiler optimisation; <code>CONFIG_EMBEDDED</code> (2.6); Linux Tiny Kernel patches (remove <code>printk</code> and strings, warn about excess inline functions).</li>
<li><b>Applications:</b> prune unwanted code; <b>library optimizer</b> rebuilds shared libraries with only needed object files; small distributions (BusyBox, TinyLogin, small FTP/Web servers); smaller C libraries (<b>uClibc</b>, <b>dietlibc</b> instead of glibc).</li>
<li>Use compressed file systems (CRAMFS, JFFS2).</li></ul>`},

{id:'u3-mem',title:'Tuning Kernel Memory',html:`
<ul><li>Cut statically allocated data structures (check <code>System.map</code>).</li><li>Cut unused code in the kernel.</li><li>Avoid improper <code>kmalloc</code> use (it rounds up to power-of-two sizes, wasting memory).</li><li>Use the <code>__init</code> directive so init code/data is freed after boot.</li><li>Cut holes in physical memory.</li><li>XIP (execute in place) from flash to save RAM.</li></ul>
<div class="note warn"><b>Mistake to avoid:</b> do not mix up storage optimisation (flash size) with memory tuning (RAM usage).</div>`}
],
quick:`<p><b>Key terms:</b> flash map, MTD, FTL, CFI, ECC, OOB, erase region, wear levelling, concatenation, XIP.</p>
<p><b>Numbers:</b> char major 90, block major 31, 16 block minors; NOR ≈ 10⁵ cycles, NAND ≈ 10⁶; JFFS2 reserves 5 blocks, GC 99:1.</p>
<p><b>Common mistakes:</b> saying NOR has fast write (it is slow); forgetting that CRAMFS needs the MTD <i>block</i> device.</p>
<p><b>Mnemonic:</b> NOR = <i>No</i> RAM copy needed (executes in place); NAND = <i>Needs</i> copy.</p>`,
qbank:[
{marks:10,q:'Explain with neat diagram MTD architecture.',a:`<p>MTD handles on-board flash. It has four parts: <b>MTD core</b> (links low-level drivers to applications and gives character and block modes), <b>low-level flash drivers</b> (NOR/NAND), <b>flash BSP/mapping driver</b> (board wiring: probe, add_device, partition routines) and <b>MTD applications</b> (JFFS2, NFTL, upgrade manager, regular file systems like CRAMFS via the block device).</p><p>See the MTD Architecture topic for the diagram. Drivers export read/write, erase, lock/unlock, sync, suspend/resume, and for NAND read_ecc/write_ecc and read_oob/write_oob. The central structure is <code>mtd_info</code>, stored in <code>mtd_table[]</code>.</p>`},
{marks:10,q:'Explain the techniques to optimize the kernel memory usage.',a:`<ol><li>Cut statically allocated data structures (find big ones in System.map).</li><li>Remove unused kernel code.</li><li>Use kmalloc properly (power-of-two rounding wastes memory).</li><li>Use <code>__init</code> so init sections are freed after boot.</li><li>Cut holes in physical memory.</li><li>XIP – run code directly from flash.</li></ol>`},
{marks:5,q:'Differentiate between the NOR and NAND Flash chips.',a:`<p>Use the NOR vs NAND table above: access (random vs page/block), interface, code execution, performance, bad blocks, usage, life span.</p>`},
{marks:10,q:'With pseudocode, illustrate the probe function in MTD driver for NOR flash chip.',a:`<p>Write the pseudocode shown in "Sample MTD Driver for NOR Flash": allocate mtd and private info, call PROBE_FLASH, fail if zero chips, fill mtd (erasesize, size, type, function pointers), allocate per-chip state with waitqueue and spinlock, register in map, return mtd. Mention that it is called via <code>do_map_probe()</code>.</p>`},
{marks:5,q:'Explain different types of file system supported by the embedded system.',a:`<p>Flash-based: CRAMFS, JFFS, JFFS2. Memory-based: ramdisk/initrd, RAMFS. Network: NFS. Logical: PROC. One-two lines each, as in "Embedded File Systems".</p>`},
{marks:10,q:'Define Flash map. Discuss the design issues. Show a flash map for 4 MB flash.',a:`<p>Definition, three design issues (partitioning, access method, upgrades) and the 4 MB diagram: 256 K boot loader, 640 K kernel, 2 M CRAMFS, 1.2 M JFFS2 – all given in the Flash Map topic.</p>`}
],
cards:[['Flash map','Partitioning of flash into regions for boot loader, kernel, RO and RW data'],['MTD','Linux subsystem that treats flash as memory devices, exporting char and block devices'],['FTL','Flash Translation Layer: emulates a block device on flash'],['Wear levelling','Spreading erase/writes across all sectors to extend flash life'],['OOB data','NAND spare area per page holding ECC and bad-block info'],['CRAMFS','Compressed read-only file system, zlib per 4 KB, built with mkcramfs'],['JFFS2','Log-structured, compressed flash file system with GC thread'],['MTD char / block major','90 / 31']],
mcq:[{q:'Which flash type can execute code directly?',o:['NAND','NOR','Both','Neither'],a:1,e:'NOR is connected like SRAM on the address/data bus, so it supports execute-in-place.'},
{q:'MTD block devices have major number:',o:['90','31','130','10'],a:1,e:'Char = 90, block = 31 (up to 16 minors).'},
{q:'Writing on flash changes bits from:',o:['0 to 1','1 to 0','Either way','Neither'],a:1,e:'Erase sets bits to 1; write converts 1 to 0.'},
{q:'Which file system is read-only and compressed?',o:['JFFS2','RAMFS','CRAMFS','NFS'],a:2,e:'CRAMFS uses zlib compression and is read-only.'},
{q:'In JFFS2 garbage collection, how often is a clean block picked?',o:['1 in 100','1 in 10','Never','1 in 2'],a:0,e:'99 of 100 picks use the dirty list; 1 in 100 picks clean for wear levelling.'}]
});
