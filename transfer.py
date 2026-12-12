"""Independent application cases for the eight expanded paths' suggested goals."""
import random

CASES = {
    "sj4": [
        ("At tick 2, A needs 6 ticks and B needs 4. C arrives at tick 3 needing 1. Who runs first under nonpreemptive SJF?", "B", "A", "C", "Only A and B are ready at dispatch. B has the shorter burst."),
        ("A starts an 8-tick burst at 0. A one-tick task arrives at 2. When does A finish under nonpreemptive SJF?", "8", "9", "2", "An arrival cannot interrupt the running job."),
        ("Three jobs arrive together with bursts 7, 2 and 4. How long does the longest wait under SJF?", "6 ticks", "2 ticks", "13 ticks", "The two shorter jobs consume 2 + 4 ticks before the longest starts."),
    ],
    "ps4": [
        ("Three equal-priority ready tasks arrived in order R, P, Q. With FCFS ties, who goes second?", "P", "R", "Q", "The tie preserves arrival order."),
        ("A and B have equal priority. A arrived first but B has a shorter burst. The tie rule is shortest burst. Who runs first?", "B", "A", "Neither can run", "Only the stated secondary rule decides the tie."),
        ("Two ready jobs have equal priority and arrival time. Only priority and arrival order are specified. Which job runs first?", "A further tie rule is needed", "The larger job", "Always the smaller job", "Neither specified key distinguishes the jobs."),
    ],
    "sy4": [
        ("A pool starts with five permits. Three successful waits occur and one holder signals. How many permits are available?", "3", "1", "2", "Subtract three acquisitions and add one release."),
        ("A semaphore has zero permits and two waiting threads. One signal occurs. How many waiting threads can newly acquire a permit?", "1", "2", "0", "A single signal supplies one permit."),
        ("Four printers each serve one job at a time. What initial count lets all four work without overbooking?", "4", "1", "0", "Each free printer contributes one permit."),
    ],
    "dl4": [
        ("A holds the only scanner and waits for a printer. B holds one printer and waits for the scanner. A second printer is free. Is deadlock forced?", "No, A can use the spare printer", "Yes, any cycle suffices", "Yes, B owns a printer", "Multiple instances can break a circular dependency."),
        ("A waits for B, B for C, and C for A. Each needs a unique resource held by the next and cannot release early. What happens?", "All three are deadlocked", "Only C is blocked", "A proceeds first", "Every member waits on the next with no alternative instance."),
        ("In a resource allocation graph with multiple instances and no cycle, what can be concluded?", "There is no deadlock", "Deadlock is certain", "A cycle is unnecessary for deadlock", "A cycle remains necessary even when it is insufficient."),
    ],
    "ma4": [
        ("Free holes have sizes 3, 6 and 7 KiB. What is the largest contiguous request that fits?", "7 KiB", "16 KiB", "9 KiB", "Without relocation the largest single hole is the limit."),
        ("Adjacent free blocks of 6 and 8 KiB are coalesced. A 12 KiB job uses the merged hole. What remains?", "2 KiB", "6 KiB", "The job cannot fit", "Coalescing creates a contiguous 14 KiB block."),
        ("Ten nonadjacent 2 KiB holes are separated by live allocations. Which operation can create room for a contiguous 10 KiB request?", "Compact movable allocations", "Switch from first fit to best fit", "Sort holes by size", "Moving the intervening allocations can consolidate free space."),
    ],
    "vm4": [
        ("A lookup repeatedly accesses the same cache entry within a millisecond. Which property helps?", "Temporal locality", "Only spatial locality", "No reuse", "A recently used entry is reused soon."),
        ("A program reads adjacent array elements once each. What kind of locality does this illustrate most directly?", "Spatial locality", "Temporal reuse of each element", "Neither", "Successive addresses are close together."),
        ("Which trace shows the shortest reuse interval for page A?", "A A B C", "A B A C", "A B C A", "The first trace immediately repeats A."),
    ],
    "fs4": [
        ("A contiguous file begins at block 120. Where is its sixth block?", "125", "126", "114", "The sixth block is at offset five."),
        ("A file occupies blocks 80 through 89. What is the zero-based index of block 87?", "7", "8", "9", "Subtract the starting address from the physical address."),
        ("A contiguous file starts at block 15 and spans 9 blocks. Which block must be free for in-place growth by one block?", "24", "23", "25", "The last occupied block is 15 + 8, so 24 is next."),
    ],
    "ds4": [
        ("SCAN starts at 40 moving down on 0–99. Requests are 10 and 60. Which cylinder is the reversal point?", "0", "10", "40", "SCAN reaches the physical end before reversing."),
        ("SCAN starts at 60 moving up on 0–100. Requests are 75 and 45. How far does it travel through the last service?", "95 cylinders", "45 cylinders", "55 cylinders", "Travel 40 to the upper end and 55 back to 45."),
        ("SCAN moves down from 70. Requests are 55, 80 and 30. What is the service order?", "55, 30, 80", "80, 55, 30", "55, 80, 30", "Serve decreasing positions before reversing at the bottom."),
    ],
}

def transfer_question(key, index):
    prompt, right, wrong, other, reasoning = CASES[key][index - 5]
    options = [right, wrong, other]
    random.Random(f"transfer-{key}-{index}").shuffle(options)
    return dict(text=prompt, options=options, answer=options.index(right),
                explanation=reasoning, feedback=[""] * 3)
