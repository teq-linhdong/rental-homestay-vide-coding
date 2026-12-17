// Command api chạy API.
package main

import (
	"context"
	"fmt"
	"io"
	"os"
	"os/signal"
	"syscall"

	"happy-home/backend/internal/app"
	"happy-home/backend/internal/config"
	"happy-home/backend/internal/logs"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	err := run(ctx, os.Getenv, os.Stdout)

	stop()

	if err != nil {
		fmt.Fprintln(os.Stderr, "api:", err)
		os.Exit(1)
	}
}

func run(ctx context.Context, getenv func(string) string, logOutput io.Writer) error {
	cfg, err := config.Load(getenv)
	if err != nil {
		return err
	}

	application, err := app.New(ctx, cfg, logs.New(logOutput, cfg.LogLevel))
	if err != nil {
		return err
	}
	defer application.Close()

	return application.Run(ctx)
}
