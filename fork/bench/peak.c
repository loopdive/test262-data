// Runs a program and writes to a file when it started (ms since 1970), how long it took (ms), its peak memory (kB) and
// its exit code or, below zero, the signal that ended it: peak <file> <seconds allowed> <program> [arguments]
// A program of its own, because a new process counts the memory of the one that started it: Node.js would add 40 MB.
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/resource.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

static double now(void) {
  struct timespec t;
  clock_gettime(CLOCK_REALTIME, &t);
  return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

int main(int count, char **arguments) {
  if (count < 4) return 2;
  double start = now();
  pid_t child = fork();
  if (child < 0) return 2;
  if (!child) {
    setpgid(0, 0);
    alarm(0);
    execvp(arguments[3], arguments + 3);
    perror(arguments[3]);
    _exit(127);
  }
  setpgid(child, child);
  pid_t watch = fork();
  if (!watch) {
    sleep(atoi(arguments[2]));
    kill(-child, SIGKILL);
    _exit(0);
  }
  int status;
  struct rusage used;
  wait4(child, &status, 0, &used);
  double end = now();
  kill(watch, SIGKILL);
  FILE *out = fopen(arguments[1], "w");
  if (!out) return 2;
  fprintf(out, "%.3f %.3f %ld %d\n", start, end - start, used.ru_maxrss, WIFEXITED(status) ? WEXITSTATUS(status) : -WTERMSIG(status));
  return fclose(out) ? 2 : 0;
}
