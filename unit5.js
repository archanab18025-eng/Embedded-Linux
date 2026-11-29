/* ===== Unit 5: Porting Applications & Real-Time Linux (Text book ch. 6 & 7). ===== */
window.DATA.units.push({
id:'u5', title:'Unit 5 · Porting & Real-Time Linux', color:'#2e8b57',
topics:[
{id:'u5-arch',title:'Architectural Comparison: RTOS vs Linux',html:`
<p>Porting from a traditional RTOS (VxWorks, pSOS, Nucleus) to embedded Linux is hard because Linux has an entirely different programming model.</p>
<table><tr><th></th><th>Traditional RTOS (flat memory)</th><th>Linux (MMU based)</th></tr>
<tr><td>Memory</td><td>No MMU; kernel and apps form one image in one physical address space</td><td>MMU gives each process its own protected virtual address space</td></tr>
<tr><td>Kernel access</td><td>Simple function calls</td><td>Well-defined system-call interface</td></tr>
<tr><td>Drawback</td><td>Any app can corrupt kernel or other apps' data</td><td>Complex API/service calls</td></tr></table>
<h4>Porting issues</h4>
<ul><li>Apps sharing one address space must move to Linux's protected virtual address spaces.</li><li>RTOS native APIs (task creation, IPC, timers) need a mapping to equivalent Linux APIs.</li><li>Linux kernel interface is not a function call, so user apps cannot call drivers/kernel directly.</li></ul>`},

{id:'u5-road',title:'Application Porting Roadmap',html:`
<ol><li><b>Decide the porting strategy:</b> split RTOS tasks into <i>user-space</i> and <i>kernel</i> tasks (a function touching device registers is a kernel function; one reading a file is user space). Kernel tasks always become Linux kernel threads.</li>
<li><b>Write an OSPL</b> (operating system porting layer).</li>
<li><b>Write a kernel API driver</b> when a task needs both user and kernel functions.</li></ol>
<h4>User-space approaches</h4>
<table><tr><th>One-process model</th><th>Multiprocess model</th></tr>
<tr><td>All user-space RTOS tasks become threads of a single Linux process. <b>Advantage:</b> least porting effort, fewest code changes.</td><td>Tasks are classified: <i>unrelated</i> (loosely coupled, use RTOS IPC) → separate processes; <i>related</i> (share globals/callbacks) → threads in one process; <i>key</i> tasks (e.g. watchdog) → separate processes for protection.</td></tr></table>
<svg viewBox="0 0 520 200" role="img" aria-label="Multiprocess model"><rect class="h" x="10" y="10" width="150" height="70"/><text x="35" y="35">Process 1</text><text x="25" y="58">unrelated task</text><rect class="h" x="185" y="10" width="150" height="70"/><text x="205" y="35">Process 2</text><text x="195" y="52">related tasks =</text><text x="195" y="68">threads T1 T2 T3</text><rect class="h" x="360" y="10" width="150" height="70"/><text x="385" y="35">Process 3</text><text x="380" y="58">key task (watchdog)</text><rect class="b" x="10" y="110" width="500" height="35"/><text x="170" y="133">Linux kernel (+ kernel threads for kernel tasks)</text><line x1="85" y1="80" x2="85" y2="110"/><line x1="260" y1="80" x2="260" y2="110"/><line x1="435" y1="80" x2="435" y2="110"/></svg>
<p><b>Multiprocess benefits:</b> per-process memory protection; a task cannot corrupt another's address space; extensible; fully exploits Linux's programming model. <b>Drawbacks:</b> time-consuming migration, most applications may need redesign, and porting user-space libraries is slow.</p>
<h4>OSPL mapping</h4>
<p>OSPL emulates RTOS APIs with Linux APIs. <b>One-to-one:</b> one Linux API per RTOS API (arguments or return values may differ but behaviour is the same). <b>One-to-many:</b> several Linux APIs needed; kernel APIs also mapped. One library can link both user and kernel versions. APIs that cannot be emulated force a rewrite of that code.</p>
<h4>Kernel API driver</h4>
<p>If function <code>func</code> calls user function <code>func1</code> and kernel function <code>func2</code>, a <b>kernel API driver</b> lets <code>func</code> stay in user space by exposing <code>func2</code> through a user-space interface.</p>`},

{id:'u5-pthreads',title:'Programming with Pthreads',html:`
<p>Example: a simple MP3 player (<code>player.c</code>) with an <b>initialization</b> phase (audio subsystem started in a separate thread) and a <b>decoding</b> phase: the main thread reads the file and enqueues data; the decoder thread dequeues, decodes and plays; the queue is shared.</p>
<h4>Thread creation and exit</h4>
<pre>int pthread_create(pthread_t *thread_id, const pthread_attr_t *attr,
                   void *(*start_routine)(void *), void *arg);
void pthread_exit(void *return_val);
int pthread_join(pthread_t tid, void **thread_return_val);</pre>
<p><code>pthread_create</code> returns 0 on success and stores the id; NULL attributes mean defaults (policy and priority inherited). <code>pthread_join</code> blocks until thread <code>tid</code> exits (like <code>wait4</code> for processes). In the player, <code>system_init()</code> creates <code>audio_init</code> in a new thread (<code>audio_tid</code>) and joins it, printing an error if it fails.</p>
<h4>Mutex and condition variable</h4>
<ul><li><b>Mutex</b> = binary semaphore for exclusive access: lock, operate, unlock; lock is atomic; <code>trylock</code> is non-blocking. Init: <code>PTHREAD_MUTEX_INITIALIZER</code> or <code>pthread_mutex_init()</code>.</li>
<li><b>Types</b> (differ when the owner relocks): fast → deadlock; recursive → count incremented, unlocked at zero; error-check → returns <code>EDEADLK</code>.</li>
<li><b>Condition variable:</b> waits for events; tied to a predicate over shared data. Checking the predicate and sleeping is atomic via the mutex.</li></ul>
<pre>/* consumer (decoder thread) */
pthread_mutex_lock(&amp;lock);
while (is_empty_queue()) pthread_cond_wait(&amp;cond, &amp;lock);
buffer = get_queue();
pthread_mutex_unlock(&amp;lock);

/* producer (main thread) */
pthread_mutex_lock(&amp;lock);  add_queue(buffer);  pthread_mutex_unlock(&amp;lock);
pthread_cond_signal(&amp;cond);</pre>
<h4>Cancellation and detached threads</h4>
<p><code>pthread_cancel(tid)</code> requests termination (then <code>pthread_join</code>). <code>pthread_setcancelstate</code> enables/disables it; <code>pthread_setcanceltype</code> chooses ASYNCHRONOUS (immediate) or DEFERRED (next cancellation point). Detached threads need no join: set <code>PTHREAD_CREATE_DETACHED</code> in attributes or call <code>pthread_detach()</code> (also <code>pthread_detach(pthread_self())</code>).</p>`},

{id:'u5-ospl',title:'Operating System Porting Layer (OSPL)',html:`
<p>An OSPL emulates RTOS APIs using Linux APIs so existing code changes minimally. RTOS task APIs map one-to-one and one-to-many.</p>
<table><tr><th>RTOS</th><th>Linux user space</th><th>Linux kernel space</th></tr>
<tr><td>Mutex init</td><td>pthread_mutex_init</td><td>init_MUTEX</td></tr><tr><td>Mutex lock</td><td>pthread_mutex_lock</td><td>down, down_interruptible</td></tr><tr><td>Mutex unlock</td><td>pthread_mutex_unlock</td><td>up</td></tr><tr><td>Mutex trylock</td><td>pthread_mutex_trylock</td><td>down_trylock</td></tr></table>
<p><code>init_MUTEX</code> initialises a semaphore to 1.</p>
<h4>Task APIs</h4>
<pre>rtosError_t rtosCreateTask(char *name, rtosEntry_t routine, char *arg1, int arg2,
        void *arg3, int priority, int stackSize, rtosTask_t *tHandle);
void rtosDeleteTask(rtosTask_t tHandle);</pre>
<ul><li><b>User space:</b> <code>pthread_create</code> runs <code>wrapper_routine</code>, which sets priority with <code>nice</code> (using <code>rtos_to_nice()</code> to convert the priority scale) and then calls the real entry routine. Thread id kept in <code>tHandle->thread_id</code>.</li>
<li><b>Kernel space:</b> a task is a <b>kernel thread</b> (<code>kernel_thread</code>). <code>rtosCreateTask</code> allocates a completion (<code>init_completion</code>), fills a <code>karg_t</code> and starts <code>wrapper_routine</code>. <code>rtosDeleteTask</code> sends a signal then <code>wait_for_completion</code>; the thread calls <code>complete</code> before exit.</li></ul>`},

{id:'u5-rt',title:'Real-Time Systems & Linux',html:`
<p>In real-time systems correctness depends on both the result and the time it is produced. POSIX 1003.1b: the ability to provide a required level of service in a <b>bounded response time</b>.</p>
<table><tr><th>Hard real-time</th><th>Soft real-time</th></tr><tr><td>Guaranteed worst-case response; whole system (OS, apps, HW) designed for it. Defence, flight control, satellites, medical instruments, nuclear reactors.</td><td>Missing a deadline is not a failure. Multimedia, VoIP, consumer devices, streaming.</td></tr></table>
<h4>Why Linux is not real-time</h4>
<ul><li>High interrupt latency.</li><li>High scheduler latency due to the non-preemptive kernel.</li><li>IPC, memory allocation etc. lack deterministic timing.</li><li>Virtual memory and system calls add non-determinism.</li></ul>
<div class="note imp">Key difference from an RTOS: <b>deterministic timing</b> of all OS services. Hard RT variants: RTLinux, RTAI. Kernel patches make Linux suitable for soft real-time.</div>
<h4>Kernel response time (example: disk I/O completes)</h4>
<p>Interrupt raised → block driver ISR runs → wakes the waiting task (moved to run queue) → kernel calls <code>schedule()</code> when allowed → context switch to the task. <b>Kernel response time</b> = time from interrupt raised to the waiting task running. Four components:</p>
<ol><li><b>Interrupt latency</b> – device raises interrupt to handler start.</li><li><b>ISR duration</b> – time to execute the handler.</li><li><b>Scheduler latency</b> – ISR completion to scheduler function running.</li><li><b>Scheduler duration</b> – time to pick the next task and context switch.</li></ol>`},

{id:'u5-lat',title:'Interrupt Latency & ISR Duration',html:`
<p><b>Causes of interrupt latency</b> (a major source of non-determinism):</p>
<ul><li><b>Disabling interrupts for long:</b> <code>local_irq_disable/local_irq_save</code>, or <code>spin_lock_irqsave/spin_lock_irq</code> disable all interrupts in a critical section.</li>
<li><b>Fast interrupt handlers from badly written drivers:</b> all interrupts are disabled while a fast handler runs, so a slow device registered as fast delays high-priority devices.</li></ul>
<div class="note tip">Drivers must not add to interrupt latency. Measure with <b>intlat</b> (Andrew Morton; 2.3/2.4 era, x86).</div>
<p><b>ISR duration</b> is under the ISR writer's control. Non-determinism arises from the <b>softirq</b> part: the top half does the minimum and softirq does the rest, but softirq runs with interrupts enabled (can be interrupted by hard IRQs) and may run in the non-real-time kernel daemon <code>ksoftirqd</code>. So a real-time device's ISR should have no softirq component; do all work in the top half.</p>`},

{id:'u5-sched',title:'Scheduler Latency, Preemption & Low-Latency Patches',html:`
<div class="note imp">Scheduler latency is the <b>major contributor</b> to increased kernel response time.</div>
<h4>Causes in Linux 2.4</h4>
<ul><li><b>Non-preemptive kernel:</b> scheduling happens on return from an interrupt or system call; if a process is in kernel mode, the decision waits until it returns to user mode, so a high-priority task cannot preempt a low-priority one in a system call. Latency can be tens to hundreds of ms.</li>
<li><b>Interrupt disable times:</b> if interrupts are off for long, the timer interrupt is delayed and so is scheduling.</li></ul>
<h4>Kernel preemption (MontaVista patch)</h4>
<p>It is safe to preempt kernel-mode code outside spinlock-protected sections. A new <code>preempt_count</code> field in the task structure: 0 = preemptible, non-zero = disabled. <code>preempt_disable</code> increments, <code>preempt_enable</code> decrements (enabled only at 0). Spinlock routines call them on lock/unlock, and the assembly for return from interrupt/system call checks <code>preempt_count</code> before calling the scheduler.</p>
<svg viewBox="0 0 520 190" role="img" aria-label="Scheduler latency preemptive vs non-preemptive"><text x="10" y="18">Non-preemptive: Task 2 runnable at T1, scheduled at T2 → latency = T2 − T1</text><rect class="b" x="10" y="28" width="150" height="26"/><text x="25" y="46">Task1 kernel mode</text><rect class="h" x="160" y="28" width="120" height="26"/><text x="175" y="46">Task 2 runs</text><text x="150" y="70">T1</text><text x="270" y="70">T2</text>
<text x="10" y="108">Preemptive: preempted at T1' (after critical region) → latency = T1' − T1</text><rect class="b" x="10" y="118" width="90" height="26"/><text x="15" y="136">Kernel mode</text><rect class="b" x="100" y="118" width="40" height="26"/><text x="103" y="136">crit.</text><rect class="h" x="140" y="118" width="120" height="26"/><text x="155" y="136">Task 2 runs</text><text x="95" y="162">T1</text><text x="135" y="162">T1'</text></svg>
<h4>Low-latency patches (Ingo Molnar, Andrew Morton)</h4>
<p>Add explicit <b>schedule points</b> in long-running kernel code (e.g. long list iterations), sometimes by <b>lock breaking</b> (drop spinlock, reschedule, reacquire). Maximum latency becomes the longest gap between two schedule points. Measure with <b>Schedstat</b>.</p>`},

{id:'u5-dur',title:'Scheduler Duration & the O(1) Scheduler',html:`
<p>Scheduler duration = time to select the next task and context switch. In 2.4 it grew <b>linearly with the number of tasks</b>.</p>
<ul><li><b>Goodness loop:</b> all tasks (real-time too) sit in a single run queue; each call to the scheduler scans the whole queue for the highest-priority task.</li>
<li><b>Recalculation loop:</b> when the time quanta of all runnable processes expire, the scheduler recalculates every time slice.</li></ul>
<h4>O(1) scheduler (Ingo Molnar, 2.4.20 onwards)</h4>
<p>Uses two priority-ordered arrays, <b>active</b> and <b>expired</b>, each with a run queue per priority; a <b>bitmap</b> of non-empty queues makes finding the highest-priority task O(1). A task that uses up its quantum goes to the expired array with a refilled quantum. When the active array is empty the two <b>pointers are swapped</b>. Also favours interactive tasks.</p>
<svg viewBox="0 0 440 170" role="img" aria-label="O(1) scheduler"><rect class="h" x="20" y="25" width="150" height="110"/><text x="60" y="45">Active array</text><text x="35" y="75">prio 0 queue</text><text x="35" y="95">prio 1 queue</text><text x="35" y="115">… bitmap index</text><rect class="b" x="260" y="25" width="150" height="110"/><text x="295" y="45">Expired array</text><text x="275" y="75">prio 0 queue</text><text x="275" y="95">prio 1 queue</text><path d="M170 60 L260 60"/><text x="178" y="52">quantum used</text><path d="M260 110 L170 110"/><text x="170" y="128">swap pointers when active empty</text></svg>
<div class="note tip">Ordered arrays fix the goodness loop; pointer switching fixes the recalculation loop.</div>
<h4>Context switch time</h4>
<p>Schedulable items: kernel threads (no user mappings) and user processes/threads (threads share text, data, heap; have separate stacks). Context switch = switch registers and kernel stack (same for threads and processes) + switch virtual memory area (processes only; reloads TLB/page tables, expensive). Measure with <b>lmbench</b>.</p>`},

{id:'u5-posix',title:'User-Space Real-Time (POSIX.1b)',html:`
<p>IEEE <b>POSIX.1b (1003.1b)</b> defines interfaces for portable applications with real-time requirements. POSIX also defines .1d, .1j, .21 and .2h for real-time, but the .1b extensions are the ones commonly implemented.</p>`}
],
quick:`<p><b>Key terms:</b> flat memory model, OSPL, kernel API driver, one-process/multiprocess model, pthread mutex/condvar, kernel response time, preempt_count, goodness loop, recalculation loop, active/expired array.</p>
<p><b>Four components:</b> interrupt latency, ISR duration, scheduler latency, scheduler duration.</p>
<p><b>Tools:</b> intlat (interrupt latency), Schedstat (scheduler latency), lmbench (context switch).</p>
<p><b>Mistakes:</b> forgetting kernel tasks always become kernel threads; saying O(1) removes the need for priorities (it uses priority arrays).</p>
<p><b>Mnemonic:</b> <i>I-I-S-S</i> – Interrupt latency, ISR duration, Scheduler latency, Scheduler duration.</p>`,
qbank:[
{marks:10,q:'Justify technically why scheduler latency is the major contributor to the increased kernel response time in Linux 2.4.',a:`<p>Interrupt latency and ISR duration can be controlled by the driver writer, and scheduler duration is bounded per call, but in 2.4 scheduling could only happen when the kernel returns to user mode. A low-priority task inside a system call could not be preempted, so a high-priority task waited tens to hundreds of ms. Long interrupt-disable periods delayed the timer interrupt and further delayed scheduling. Remedies: kernel preemption (<code>preempt_count</code>) and low-latency patches (schedule points, lock breaking). See the Scheduler Latency topic and Fig 7.1.</p>`},
{marks:10,q:'What is the goodness loop and the recalculation loop? Explain how these two problems are addressed by the O(1) scheduler.',a:`<p>Goodness loop: single run queue scanned fully for the best task on every schedule, O(n). Recalculation loop: all time slices recomputed when quanta expire, O(n). O(1) scheduler: priority-ordered <b>active/expired arrays</b> with a bitmap make selection O(1) (fixes goodness loop); expired tasks get a refilled quantum, and when the active array empties the <b>pointers are swapped</b> (fixes recalculation loop). Add the diagram.</p>`},
{marks:5,q:'With code snippet, explain the difference between kernel down and down_interruptible function.',a:`<div class="note warn"><b>Note:</b> the slides only list these in the mutex table; the snippet below is a model answer from general kernel knowledge.</div>
<pre>DECLARE_MUTEX(sem);           /* semaphore initialised to 1 */

down(&amp;sem);                   /* sleeps UNINTERRUPTIBLY: signals cannot wake it */
/* critical section */
up(&amp;sem);

if (down_interruptible(&amp;sem)) /* returns non-zero if a signal arrived */
    return -ERESTARTSYS;      /* semaphore NOT acquired */
/* critical section */
up(&amp;sem);</pre>
<p><code>down()</code> puts the task in an uninterruptible sleep (process cannot be killed while waiting). <code>down_interruptible()</code> sleeps in an interruptible state; a signal wakes it and it returns non-zero, so the code must check the return value and not enter the critical section. Both are used to emulate RTOS mutex lock in the kernel.</p>`},
{marks:10,q:'With code snippet for a simple MP3 player, illustrate thread creation and exit functions.',a:`<pre>pthread_t audio_tid;
void *audio_init(void *arg)
{
    int sample = *(int *)arg;
    /* init decoder and audio output; optionally play sample 2 s */
    if (init_failed) pthread_exit((void *)-1);
    pthread_exit((void *)0);          /* set exit status and terminate */
}
int system_init(void)
{
    void *status; int sample = 1;
    if (pthread_create(&amp;audio_tid, NULL, audio_init, &amp;sample) != 0)
        return FAIL;                  /* NULL attr: default attributes */
    pthread_join(audio_tid, &amp;status); /* wait for audio_init to exit */
    if (status != 0) printf("audio_init failed\n");
    return OK;
}</pre><p>Explain: <code>pthread_create</code> returns 0 on success and stores the thread id; <code>pthread_exit</code> sets the status; <code>pthread_join</code> works like <code>wait4</code>. Then show the decoder thread creation with condition variable (see Pthreads topic).</p>`},
{marks:10,q:'With suitable block diagram, discuss the benefits and drawbacks arising from the multiprocess porting strategy.',a:`<p>Draw the multiprocess diagram (unrelated tasks → processes, related tasks → threads in one process, key tasks → separate processes). <b>Benefits:</b> per-process memory protection, no cross-corruption, extensible, uses Linux fully. <b>Drawbacks:</b> time-consuming migration, redesign of most apps, porting of user-space libraries is slow. Compare with the one-process model (least effort, no protection).</p>`},
{marks:10,q:'Differentiate between rtosMutexUnlock and rtosMutexTryLock emulation in user space and kernel space with suitable codes.',a:`<div class="note warn"><b>Note:</b> the slides give only the mapping table; code is a model answer.</div>
<pre>/* ---- user space ---- */
rtosError_t rtosMutexUnlock(rtosMutex_t *m)
{ return pthread_mutex_unlock(&amp;m->lock) == 0 ? RTOS_OK : RTOS_ERR; }
rtosError_t rtosMutexTryLock(rtosMutex_t *m)
{ return pthread_mutex_trylock(&amp;m->lock) == 0 ? RTOS_OK : RTOS_BUSY; }

/* ---- kernel space (#ifdef __KERNEL__) ---- */
rtosError_t rtosMutexUnlock(rtosMutex_t *m)
{ up(&amp;m->sem); return RTOS_OK; }
rtosError_t rtosMutexTryLock(rtosMutex_t *m)
{ return down_trylock(&amp;m->sem) == 0 ? RTOS_OK : RTOS_BUSY; }</pre>
<p><b>Unlock:</b> releases the mutex; <code>pthread_mutex_unlock</code> in user space, <code>up()</code> in kernel. <b>TryLock:</b> non-blocking acquire; <code>pthread_mutex_trylock</code> / <code>down_trylock</code>. Both trylock calls return 0 when acquired, non-zero when already locked, so the wrapper maps this to the RTOS success/failure code. The kernel version uses semaphores because kernel code cannot use pthreads.</p>`}
],
cards:[['Flat memory model','RTOS design: kernel and apps in one physical address space, no MMU protection'],['OSPL','Layer emulating RTOS APIs using Linux APIs'],['Kernel response time','Interrupt raised until the waiting task runs'],['Interrupt latency','Device raises interrupt to handler start'],['preempt_count','Zero = kernel preemptible; incremented by spinlocks'],['Goodness loop','Scanning the whole run queue for best task (O(n))'],['O(1) scheduler','Active/expired priority arrays + bitmap; pointer swap'],['pthread_join','Blocks until the given thread exits (like wait4)'],['Hard vs soft RT','Guaranteed worst-case deadline vs occasional misses tolerated']],
mcq:[{q:'In the O(1) scheduler, recalculation loop is avoided by:',o:['Bitmap','Swapping active and expired pointers','Lock breaking','Kernel preemption'],a:1,e:'When the active array empties the pointers are switched.'},
{q:'preempt_count == 0 means:',o:['Preemption disabled','Kernel can be preempted','Interrupts disabled','Thread detached'],a:1,e:'A non-zero count disables kernel preemption.'},
{q:'Kernel equivalent of pthread_mutex_trylock in OSPL:',o:['up','down','down_trylock','init_MUTEX'],a:2,e:'See the mutex mapping table.'},
{q:'Which tool measures interrupt latency?',o:['Schedstat','lmbench','intlat','nice'],a:2,e:'intlat by Andrew Morton; Schedstat is for scheduler latency, lmbench for context switch.'},
{q:'Key tasks like a watchdog should be ported as:',o:['Threads','Separate processes','Kernel modules','Detached threads'],a:1,e:'Separate processes protect them from memory corruption.'},
{q:'Which is NOT one of the four kernel response-time components?',o:['Scheduler latency','ISR duration','Context size','Interrupt latency'],a:2,e:'The four are interrupt latency, ISR duration, scheduler latency, scheduler duration.'}]
});
