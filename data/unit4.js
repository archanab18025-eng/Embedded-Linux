/* ===== Unit 4: Embedded Drivers (Text book ch. 5). ===== */
window.DATA.units.push({
id:'u4', title:'Unit 4 · Embedded Drivers', color:'#b8561f',
topics:[
{id:'u4-drv',title:'Device Drivers – Overview & Classification',html:`
<p>Device drivers are part of the Linux I/O subsystem, which gives applications access to low-level hardware through a well-defined system-call interface. Porting drivers from other RTOSs to embedded Linux is challenging.</p>
<svg viewBox="0 0 300 250" role="img" aria-label="Linux device driver architecture"><rect class="b" x="50" y="5" width="200" height="38"/><text x="120" y="29">Applications</text><rect class="b" x="50" y="55" width="200" height="38"/><text x="105" y="79">System call layer</text><rect class="b" x="50" y="105" width="200" height="38"/><text x="95" y="129">Filesystem / Networking</text><rect class="h" x="50" y="155" width="200" height="38"/><text x="108" y="179">Device drivers</text><rect class="b" x="50" y="205" width="200" height="38"/><text x="125" y="229">Hardware</text></svg>
<table><tr><th>Class</th><th>Features</th><th>Example</th></tr>
<tr><td>Character</td><td>Sequential access, no fixed data size; accessed with open/read/write</td><td>Serial driver</td></tr>
<tr><td>Block</td><td>Random access, data in blocks; used for file systems, accessed via the file system (mediator between media and file system)</td><td>Disk driver</td></tr>
<tr><td>Network</td><td>Separate class; interacts with the protocol stack, never accessed directly, only through the networking subsystem</td><td>Ethernet driver</td></tr></table>`},

{id:'u4-tty',title:'Linux Serial Driver & TTY Subsystem',html:`
<div class="note def"><b>TTY</b> (teletype) is a type of character driver. The serial driver is tightly coupled to the TTY subsystem, which gives access to the low-level serial port. A user process never talks to the serial driver directly; TTY puts a software stack over the driver and exports everything via TTY devices.</div>
<svg viewBox="0 0 320 300" role="img" aria-label="TTY subsystem layers"><rect class="b" x="60" y="5" width="200" height="35"/><text x="130" y="28">Applications</text><rect class="h" x="40" y="60" width="240" height="170"/><rect class="b" x="70" y="72" width="180" height="35"/><text x="125" y="95">TTY I/O layer</text><rect class="b" x="70" y="122" width="180" height="35"/><text x="120" y="145">Line discipline</text><rect class="b" x="70" y="172" width="180" height="35"/><text x="120" y="195">Low-level driver</text><rect class="b" x="60" y="255" width="200" height="35"/><text x="135" y="278">Hardware</text><line x1="160" y1="40" x2="160" y2="60"/><line x1="160" y1="230" x2="160" y2="255"/></svg>
<ul><li><b>Three layers:</b> TTY I/O layer, line discipline, low-level driver.</li>
<li><b>Line discipline</b> decides how transmitted/received data is processed. Default <code>N_TTY</code> makes a serial port a standard terminal; others implement protocols such as X.25 and PPP/SLIP.</li>
<li>TTY and process management assign and manage controlling terminals automatically.</li>
<li><b>PTYs</b> (pseudo/virtual TTYs) are a powerful IPC means.</li></ul>
<div class="exam"><b>How to write:</b> definition → why apps don't access driver directly → 3-layer diagram → role of each layer → line discipline N_TTY / PPP → PTY.</div>`},

{id:'u4-serial',title:'Implementing a Serial Driver (MY_UART)',html:`
<p><b>2.4 kernel:</b> the driver fills <code>struct tty_driver</code> (device name, major/minor, all APIs needed by TTY I/O and line discipline). <b>2.6 kernel:</b> an abstraction layer (<code>serial_core.c</code>, the "UART core") handles TTY hookups, so the driver is easier to write.</p>
<p>Example hardware MY_UART: one TX register, one RX register, 9600 or 19200 baud, interrupt on end of transmission/reception, single port.</p>
<h4>Step 1 – Initialization and start-up</h4>
<p>Structures in <code>include/linux/serial_core.h</code>: <code>uart_driver</code> (name, major/minor, ports), <code>uart_port</code> (hardware configuration), <code>uart_ops</code> (function pointers). The kernel keeps one private <code>uart_state</code> per port, pointing to its <code>uart_port</code>, which points to <code>uart_ops</code>. <code>request_port()/release_port()</code> claim I/O and memory regions; <code>my_uart_startup()</code> calls <code>request_irq()</code> and <code>my_uart_shutdown()</code> calls <code>free_irq()</code>.</p>
<h4>Step 2 – Transmission</h4>
<p>The line discipline invokes <code>my_uart_start_tx()</code>; after the first character, the rest is sent from the interrupt handler via <code>my_uart_char_tx()</code> until the queue is empty. The serial core keeps a circular buffer with macros <code>uart_circ_empty()</code>, <code>uart_circ_clear()</code>, <code>uart_circ_chars_pending()</code>.</p>
<h4>Step 3 – Reception</h4>
<p>Done in interrupt context using the <b>TTY flip buffer</b>: a pair of buffers; the line discipline consumes one while the other is written. APIs: <code>tty_insert_flip_char()</code> and <code>tty_flip_buffer_push()</code>.</p>
<h4>Step 4 – Interrupt handler</h4>
<pre>irqreturn_t my_uart_irq_handler(int irq, void *dev_id, struct pt_regs *regs)
{
  unsigned int st = READ_INT_STATUS;
  if (st &amp; TX_INT_MASK) my_uart_char_tx(my_uart_port);
  if (st &amp; RX_INT_MASK) my_uart_char_rx(my_uart_port);
  return IRQ_HANDLED;
}</pre>
<h4>Step 5 – Termios settings</h4>
<p>Control options (baud rate, data bits, parity, stop bits) plus line, input and output options, implemented across TTY layers.</p>`},

{id:'u4-eth',title:'Ethernet Driver',html:`
<p>A network driver is bound to a subsystem interface. Applications use <b>sockets and IP addresses</b>; the network layer forwards socket requests to the driver. Example: a 2.4-kernel driver for a fictitious card mapped into the processor address space, with separate transmit and receive memory banks and no DMA (so <code>memcpy</code> moves data).</p>
<h4>Step 1 – Initialization</h4>
<p><code>struct net_device</code> (<code>include/linux/netdevice.h</code>) holds everything about the device. Two registration paths: driver loaded as a <b>module</b>, or <b>linked into the kernel</b>. In the latter the kernel allocates <code>net_device</code> and calls the driver's <b>probe routine</b> at start-up (listed in <code>drivers/net/Space.c</code>, e.g. <code>{lxNWProbe, 0}</code>). Probe receives a <code>net_device</code> with defaults and fills in the rest.</p>
<h4>Step 2 – Transmission and reception</h4>
<ul><li>Buffers are <b>skbuff</b>s. Kernel keeps a transmit queue per device (default length 100); protocol stack adds, kernel removes and passes to the driver's transmit API.</li>
<li>With a single hardware transmit buffer the driver must not be called while a packet is being sent. Controls: <code>netif_start_queue</code> (safe to send), <code>netif_stop_queue</code> (buffers full), <code>netif_wake_queue</code> (called from the end-of-transmit interrupt; triggers a softirq to send the next packet).</li>
<li><b>Reception:</b> allocate an skbuff and call <code>netif_rx()</code>, which schedules a softirq to process the packet.</li></ul>`},

{id:'u4-i2c',title:'I2C Subsystem on Linux',html:`
<p>I2C (Inter-IC) is a two-wire serial bus from Philips (early 1980s); speeds 100 Kbps to 3.4 Mbps; saves board space and cost and eases debugging.</p>
<ul><li><b>Lines:</b> SDA (data: address, data, ACK one bit at a time) and SCL (clock).</li>
<li><b>Master</b> starts/stops transfers and generates the clock; <b>slave</b> is addressed by the master. Either can transmit or receive. Each device has a unique 7-bit or 10-bit address.</li></ul>
<h4>Transfer phases</h4>
<table><tr><th>Phase</th><th>What happens</th></tr><tr><td>Idle</td><td>SDA and SCL both HIGH</td></tr><tr><td>Start</td><td>Master pulls SDA HIGH → LOW while SCL HIGH</td></tr><tr><td>Address</td><td>Master sends slave address + read/write bit; slave ACKs</td></tr><tr><td>Data transfer</td><td>Bytes sent bitwise; receiver ACKs each byte</td></tr><tr><td>Stop</td><td>Master pulls SDA LOW → HIGH while SCL HIGH</td></tr></table>
<p><b>Write:</b> START → slave address + write → ACK → memory address → ACK → data → ACK (repeat; address auto-increments) → STOP. <b>Read:</b> same, but slave sends data and master ACKs each byte; for the <b>last byte the master sends no ACK</b>, stopping the slave, then STOP.</p>
<h4>Software architecture (2.6 kernel)</h4>
<svg viewBox="0 0 500 330" role="img" aria-label="I2C software architecture"><rect class="b" x="170" y="5" width="160" height="35"/><text x="225" y="28">Processor</text><line x1="250" y1="40" x2="250" y2="62"/><line x1="130" y1="62" x2="370" y2="62"/><line x1="130" y1="62" x2="130" y2="85"/><line x1="370" y1="62" x2="370" y2="85"/>
<rect class="h" x="60" y="85" width="140" height="40"/><text x="75" y="110">PCF I2C adapter</text><rect class="h" x="300" y="85" width="140" height="40"/><text x="315" y="110">PCF I2C adapter</text>
<line x1="130" y1="125" x2="130" y2="300"/><line x1="370" y1="125" x2="370" y2="300"/><rect class="b" x="150" y="150" width="90" height="35"/><text x="173" y="173">EEPROM</text><rect class="b" x="150" y="210" width="90" height="35"/><text x="173" y="233">EEPROM</text><rect class="b" x="390" y="170" width="80" height="35"/><text x="415" y="193">RTC</text>
<line x1="130" y1="167" x2="150" y2="167"/><line x1="130" y1="227" x2="150" y2="227"/><line x1="370" y1="187" x2="390" y2="187"/><text x="100" y="320">I2C bus 1</text><text x="340" y="320">I2C bus 2</text></svg>
<ul><li><b>Algorithm driver:</b> basic transmit/receive handshake routines for a type of adapter (e.g. PCF8584).</li>
<li><b>Adapter driver:</b> BSP layer for the I2C subsystem; with the algorithm driver it drives each bus (two adapter drivers, both bound to the PCF8584 algorithm driver).</li>
<li><b>Slave driver:</b> routines to access one kind of slave (EEPROM, RTC).</li>
<li><b>Client driver:</b> bound with the slave driver; one per device (two EEPROM clients, one RTC client).</li></ul>`},

{id:'u4-usb',title:'USB Basics',html:`
<p>USB is a master–slave bus with a <b>tree topology</b>, host (root) at the top, max 480 Mbps. The host's USB controller driver detects attach/detach on the fly, configures the bus and triggers all transfers. Classes: storage, human interface (HID), hub, communication.</p>
<p><b>Communication:</b> unidirectional pipes called <b>endpoints</b>; device number + endpoint number identify an endpoint. Endpoints form an <b>interface</b> (a logical device such as a mouse); interfaces form <b>configurations</b> (modes).</p>
<table><tr><th>Transfer</th><th>Use</th></tr><tr><td>Control</td><td>Setup/configuration via endpoint 0 (mandatory)</td></tr><tr><td>Interrupt</td><td>Low-frequency data, HID devices</td></tr><tr><td>Bulk</td><td>Large, non-bandwidth-critical (printers)</td></tr><tr><td>Isochronous</td><td>Periodic streaming (audio/video)</td></tr></table>`},

{id:'u4-gadget',title:'USB Gadget Driver Framework',html:`
<p>Gives APIs and data structures to implement a USB <b>device</b> function (e.g. an MP3 player acting as a slave to a PC).</p>
<svg viewBox="0 0 500 340" role="img" aria-label="USB gadget architecture"><rect class="b" x="40" y="5" width="140" height="45"/><text x="85" y="32">Network stack</text><rect class="b" x="310" y="5" width="140" height="45"/><text x="355" y="32">TTY layer</text>
<line x1="110" y1="50" x2="110" y2="95"/><line x1="380" y1="50" x2="380" y2="95"/><text x="120" y="78">register_netdev</text><text x="390" y="78">tty_register_driver</text>
<rect class="h" x="30" y="95" width="440" height="100"/><rect class="b" x="50" y="110" width="150" height="45"/><text x="85" y="137">Ethernet driver</text><rect class="b" x="300" y="110" width="150" height="45"/><text x="345" y="137">Serial driver</text><text x="170" y="182">Gadget device drivers</text>
<line x1="250" y1="195" x2="250" y2="235"/><text x="260" y="220">usb_gadget_register_driver (gadget API)</text><rect class="b" x="150" y="235" width="200" height="40"/><text x="185" y="260">Gadget controller driver</text><line x1="250" y1="275" x2="250" y2="295"/><rect class="b" x="150" y="295" width="200" height="35"/><text x="185" y="318">USB hardware controller</text></svg>
<ul><li><b>Controller driver:</b> hardware abstraction; implements the gadget API; handles only a few standard control requests (device/endpoint state); manages the endpoint I/O queue and DMA transfers. It attaches as a PCI device (<code>pci_driver.probe</code>) and provides <code>usb_gadget_register_driver()</code>. Endpoint operations use <code>struct usb_ep_ops</code>.</li>
<li><b>Gadget driver:</b> the actual device function using the gadget API; handles other control requests incl. configuration. One gadget driver per function (Ethernet, serial …). The Ethernet gadget calls <code>netif_rx</code>/<code>register_netdev</code> above and the controller via the gadget API below.</li></ul>`},

{id:'u4-wdt',title:'Watchdog Timer',html:`
<div class="note def"><b>Watchdog:</b> a hardware timer that resets the processor to recover from software faults. It is primed with a count and counts down to zero; if software does not reprime it before zero, the system is presumed faulty and is reset. Some also monitor temperature and over-voltage.</div>
<p>Operations: start, set timeout, stop, reprime. Linux exports it as a character device registered as a minor of the <b>miscellaneous device</b>, <b>minor number 130</b> (<code>/dev/watchdog</code>).</p>
<h4>Functions a watchdog driver implements</h4>
<ul><li><b>Initialization:</b> <code>misc_register()</code> and register a function that disables the watchdog with the reboot notifier (<code>register_reboot_notifier</code>) so it is not running after reboot.</li>
<li><b>Open:</b> called on opening /dev/watchdog; starts (fires) the watchdog.</li>
<li><b>Release:</b> closing should stop it, but on a crash the file descriptors close automatically; so in 2.6 the daemon must signal a clean disable before exit.</li>
<li><b>Write:</b> reprimes the watchdog.</li>
<li><b>ioctl:</b> <code>WDIOC_KEEPALIVE</code> reprimes, <code>WDIOC_SETTIMEOUT</code> sets timeout.</li></ul>`},

{id:'u4-mod',title:'Kernel Modules',html:`
<p>Modules are added to a running kernel dynamically, keeping the kernel small. Three aspects: module APIs, building, loading/unloading.</p>
<ul><li><b>Entry/exit:</b> 2.4: <code>init_module()</code>/<code>cleanup_module()</code>; 2.6: <code>module_init()</code>/<code>module_exit()</code> macros.</li>
<li><b>Parameters:</b> 2.4 <code>MODULE_PARM</code>; 2.6 <code>module_param()</code>; given on the command line at load time.</li>
<li><b>Usage count:</b> <code>try_module_get()</code> / <code>module_put()</code>; count 0 means it can be unloaded.</li>
<li><b>insmod</b> links a module into the kernel by resolving symbols from the exported symbol table; <b>rmmod</b> unlinks it only if the reference count is zero.</li></ul>
<pre>#include &lt;linux/module.h&gt;
#include &lt;linux/kernel.h&gt;
#include &lt;linux/init.h&gt;
static int count = 1;                 /* module parameter */
module_param(count, int, 0444);
static int __init hello_init(void)    /* called by insmod */
{ printk(KERN_INFO "hello: loaded, count=%d\n", count); return 0; }
static void __exit hello_exit(void)   /* called by rmmod */
{ printk(KERN_INFO "hello: unloaded\n"); }
module_init(hello_init);
module_exit(hello_exit);
MODULE_LICENSE("GPL");</pre>`}
],
quick:`<p><b>Key terms:</b> TTY, line discipline, N_TTY, PTY, flip buffer, uart_core, skbuff, netif_*_queue, SDA/SCL, endpoint, gadget, watchdog reprime, insmod/rmmod.</p>
<p><b>Numbers:</b> watchdog misc minor 130; skb queue default 100; USB 480 Mbps; I2C 7/10-bit addresses.</p>
<p><b>Mistakes:</b> mixing up the I2C algorithm and adapter drivers; forgetting master sends no ACK on the last read byte; saying the app talks to the serial driver directly.</p>
<p><b>Mnemonic (TTY layers):</b> <i>I-L-L</i> – I/O layer, Line discipline, Low-level driver.</p>`,
qbank:[
{marks:10,q:'Illustrate with sample C code, how to write a kernel API module.',a:`<p>A module needs an entry function, an exit function, optional parameters, and a usage count. 2.6 sample:</p><pre>#include &lt;linux/module.h&gt;
#include &lt;linux/init.h&gt;
static int count = 1;
module_param(count, int, 0444);
static int __init kapi_init(void){ printk(KERN_INFO "loaded %d\n", count); return 0; }
static void __exit kapi_exit(void){ printk(KERN_INFO "bye\n"); }
module_init(kapi_init);
module_exit(kapi_exit);
MODULE_LICENSE("GPL");</pre><p>Build the .ko, load with <code>insmod kapi.ko count=3</code>, unload with <code>rmmod kapi</code> (only when reference count is 0, managed with <code>try_module_get()</code>/<code>module_put()</code>). In 2.4 the functions are <code>init_module()</code>/<code>cleanup_module()</code> and <code>MODULE_PARM</code>.</p>`},
{marks:10,q:'Describe the USB Gadget driver framework briefly.',a:`<p>Use the USB Gadget topic: two layers (controller driver and gadget driver) with the diagram, <code>usb_gadget_register_driver</code>, <code>usb_ep_ops</code>, and the Ethernet gadget example. Add USB basics (endpoints, 4 transfer types) as an introduction.</p>`},
{marks:10,q:'With neat block diagram, explain I2C software architecture.',a:`<p>Draw the two-bus diagram (processor → two PCF adapters → EEPROMs on bus 1, RTC on bus 2) and explain the four components: algorithm driver, adapter driver, slave driver, client driver, as in the I2C topic.</p>`},
{marks:10,q:'Illustrate with neat flowchart the data receive function using interrupt handler in USB to driver communication.',a:`<p>The slides give the receive flowchart for the serial (UART) driver, so the same flow is shown here. Reception happens in the interrupt handler:</p>
<svg viewBox="0 0 420 400" role="img" aria-label="Rx path flowchart"><rect class="h" x="140" y="5" width="140" height="30" rx="14"/><text x="170" y="25">Call from ISR</text><line x1="210" y1="35" x2="210" y2="55"/>
<path d="M210 55 L290 85 L210 115 L130 85 Z" class="b"/><text x="160" y="89">More data to read?</text><text x="296" y="80">No → deliver</text><line x1="210" y1="115" x2="210" y2="135"/>
<path d="M210 135 L290 165 L210 195 L130 165 Z" class="b"/><text x="165" y="169">Buffer available?</text><text x="296" y="160">No → deliver</text><line x1="210" y1="195" x2="210" y2="215"/>
<rect class="b" x="150" y="215" width="120" height="30"/><text x="180" y="235">Read data</text><line x1="210" y1="245" x2="210" y2="265"/>
<path d="M210 265 L290 292 L210 319 L130 292 Z" class="b"/><text x="160" y="296">Errors in status?</text><text x="296" y="288">Yes → set error flag</text><line x1="210" y1="319" x2="210" y2="339"/>
<rect class="b" x="130" y="339" width="160" height="30"/><text x="145" y="359">Insert char in flip buffer</text><path d="M130 354 L60 354 L60 85 L130 85"/>
<rect class="h" x="300" y="195" width="110" height="40"/><text x="310" y="212">Deliver data to</text><text x="310" y="228">line discipline</text></svg>
<p>Steps: ISR called → while data and buffer available: read data, read status, flag errors to TTY layer (or ignore), <code>tty_insert_flip_char()</code> → when done <code>tty_flip_buffer_push()</code> delivers the data to the line discipline → exit. A USB gadget driver follows the same idea: the controller's completion interrupt hands the received buffer up to the gadget driver.</p>`},
{marks:10,q:'In Ethernet Gadget driver, write a C function for data reception and completion using URBs.',a:`<div class="note warn"><b>Note:</b> your slides do not contain this code. This is a model answer written from general kernel knowledge in a simplified style, so adapt it to your textbook listing if it differs.</div>
<pre>/* Completion handler for a receive request (URB/usb_request) */
static void rx_complete(struct usb_ep *ep, struct usb_request *req)
{
    struct sk_buff *skb = req->context;
    struct eth_dev *dev = ep->driver_data;

    if (req->status == 0) {                 /* data received OK */
        skb_put(skb, req->actual);          /* set length */
        skb->protocol = eth_type_trans(skb, dev->net);
        netif_rx(skb);                      /* hand to network stack */
    } else {
        dev_kfree_skb_any(skb);             /* error / shutdown */
    }
    rx_submit(dev, req);                    /* queue the request again */
}

static int rx_submit(struct eth_dev *dev, struct usb_request *req)
{
    struct sk_buff *skb = alloc_skb(RX_BUF_SIZE, GFP_ATOMIC);
    if (!skb) return -ENOMEM;
    req->buf = skb->data;  req->length = RX_BUF_SIZE;
    req->complete = rx_complete;  req->context = skb;
    return usb_ep_queue(dev->out_ep, req, GFP_ATOMIC);
}</pre><p>Flow: allocate skb → queue request on the OUT endpoint → controller fills it → completion callback checks status → <code>netif_rx()</code> → resubmit.</p>`},
{marks:10,q:'Explain TTY subsystem in Linux Serial Drivers.',a:`<p>Write the TTY topic: definition, 3-layer diagram, line discipline (N_TTY, X.25, PPP/SLIP), controlling terminals, PTYs. Add the 2.4 (<code>tty_driver</code>) vs 2.6 (UART core) difference and the transmit/receive path (circular buffer, flip buffer).</p>`},
{marks:5,q:'What are the typical functionalities needed to be implemented by Watchdog drivers?',a:`<p>Initialization (<code>misc_register</code>, reboot notifier), open (start watchdog), release (stop, with clean-disable signal), write (reprime), ioctl (<code>WDIOC_KEEPALIVE</code>, <code>WDIOC_SETTIMEOUT</code>). Mention minor 130 and the start/set-timeout/stop/reprime operations.</p>`}
],
cards:[['TTY','Character-driver subsystem giving access to serial ports through a stack of layers'],['Line discipline','Layer defining how data is processed; default N_TTY, others X.25, PPP/SLIP'],['Flip buffer','Pair of TTY buffers: one read by line discipline while the other is written'],['skbuff','Linux network buffer used for transmit and receive'],['netif_wake_queue','Called from the end-of-transmit interrupt to resume sending'],['SDA / SCL','I2C data line / clock line'],['Endpoint','Unidirectional USB pipe; endpoint 0 is the control endpoint'],['Watchdog minor number','130 (misc device)'],['insmod / rmmod','Load / unload kernel module (rmmod needs refcount 0)']],
mcq:[{q:'Which structure holds all information about an Ethernet device in Linux?',o:['uart_port','net_device','usb_ep','mtd_info'],a:1,e:'struct net_device in include/linux/netdevice.h.'},
{q:'On the last byte of an I2C read, the master:',o:['Sends ACK','Sends no ACK','Sends START','Waits for stop'],a:1,e:'No ACK stops the slave from sending more data.'},
{q:'The default line discipline is:',o:['N_PPP','N_SLIP','N_TTY','N_X25'],a:2,e:'N_TTY makes a serial port a standard terminal.'},
{q:'Which USB transfer type must every device support?',o:['Bulk','Isochronous','Control','Interrupt'],a:2,e:'Every device has endpoint 0 for control transfers.'},
{q:'2.6 kernel macro to declare a module parameter:',o:['MODULE_PARM','module_param','param_init','MODULE_ARG'],a:1,e:'module_param() replaced MODULE_PARM.'},
{q:'WDIOC_KEEPALIVE does what?',o:['Stops the watchdog','Sets timeout','Reprimes the watchdog','Opens the device'],a:2,e:'It reloads the count so the system is not reset.'}]
});
