// Command admin quản lý tài khoản quản trị từ dòng lệnh. Không có endpoint công khai để tạo tài khoản.
//
// Cách dùng (mật khẩu đọc từ dòng đầu của stdin, không đi qua tham số dòng lệnh):
//
//	printf '%s\n' 'mat-khau' | go run ./cmd/admin create -email admin@example.com
package main

import (
	"bufio"
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"os/signal"
	"strings"
	"syscall"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/config"
	"happy-home/backend/internal/database"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/service"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	err := run(ctx, os.Args[1:], os.Getenv, os.Stdin, os.Stdout)

	stop()

	if err != nil {
		fmt.Fprintln(os.Stderr, "admin:", err)
		os.Exit(1)
	}
}

func run(ctx context.Context, args []string, getenv func(string) string, stdin io.Reader, out io.Writer) error {
	if len(args) == 0 || args[0] != "create" {
		return errors.New("dùng: admin create -email <email> (mật khẩu ở dòng đầu của stdin)")
	}

	flags := flag.NewFlagSet("create", flag.ContinueOnError)
	flags.SetOutput(io.Discard)

	email := flags.String("email", "", "email đăng nhập của admin")
	if err := flags.Parse(args[1:]); err != nil {
		return fmt.Errorf("đọc tham số: %w", err)
	}

	if *email == "" {
		return errors.New("thiếu -email")
	}

	password, err := bufio.NewReader(stdin).ReadString('\n')
	if err != nil && !errors.Is(err, io.EOF) {
		return fmt.Errorf("đọc mật khẩu: %w", err)
	}

	password = strings.TrimRight(password, "\r\n")
	if password == "" {
		return errors.New("mật khẩu trống ở dòng đầu của stdin")
	}

	cfg, err := config.Load(getenv)
	if err != nil {
		return err
	}

	pool, err := database.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	adminService, err := service.NewAdminService(repository.NewAdminRepository(pool), clock.System{})
	if err != nil {
		return err
	}

	if err := adminService.CreateAdmin(ctx, *email, password); err != nil {
		return fmt.Errorf("tạo tài khoản: %w", err)
	}

	fmt.Fprintln(out, "đã tạo tài khoản admin")

	return nil
}
